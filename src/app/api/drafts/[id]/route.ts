import { NextResponse } from "next/server";
import { mutateDb, readDb } from "@/lib/store";
import { applySourcesFooter, evaluateGrounding } from "@/lib/generator";
import { publishToLinkedIn, type PublishMediaAttachment } from "@/lib/linkedin";
import { buildCarouselPdfBytes } from "@/lib/carousel-pdf";
import { buildInfographicPdfBytes } from "@/lib/infographic-pdf";
import {
  ensureSchedulerRunning,
  sweepDueScheduledDraftsWithReport,
} from "@/lib/scheduler";
import type {
  CarouselSlide,
  CarouselTheme,
  FormatTab,
  InfographicSpec,
} from "@/lib/types";

export const maxDuration = 60;

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  ensureSchedulerRunning();
  const { id } = await context.params;

  try {
    const rawBody = await request.text();
    let body: {
      postText?: string;
      includeSourcesFooter?: boolean;
      carouselSlides?: CarouselSlide[];
      carouselTheme?: CarouselTheme;
      infographic?: InfographicSpec;
      preferredFormat?: FormatTab;
      scheduledFor?: string | null;
      action?: "approve" | "unapprove" | "unschedule" | "schedule" | "publish_now";
      confirmApproved?: boolean;
      attachFormat?: "none" | "carousel" | "infographic";
      infographicPngBase64?: string;
    };
    try {
      body = rawBody ? JSON.parse(rawBody) : {};
    } catch {
      return NextResponse.json(
        { error: "Invalid request payload." },
        { status: 400 }
      );
    }

    const existingDb = await readDb();
    const existingDraft = existingDb.drafts.find((d) => d.id === id);
    if (!existingDraft) {
      return NextResponse.json({ error: "Draft not found." }, { status: 404 });
    }

    if (body.action === "publish_now") {
      if (!existingDraft.approvedAt && !body.confirmApproved) {
        return NextResponse.json(
          { error: "Review and approve this draft before publishing." },
          { status: 400 }
        );
      }
      if (!existingDb.linkedin.connected) {
        return NextResponse.json(
          {
            error:
              "This post cannot be published because LinkedIn is not connected. Copy the text or download the PDF/PNG and post it yourself, or connect LinkedIn in Connections.",
          },
          { status: 400 }
        );
      }

      const textToPublish = body.postText ?? existingDraft.postText;
      const slidesToUse = body.carouselSlides ?? existingDraft.carouselSlides;
      const themeToUse = body.carouselTheme ?? existingDraft.carouselTheme;
      const infographicToUse = body.infographic ?? existingDraft.infographic;
      const formatToUse = body.preferredFormat ?? existingDraft.preferredFormat;

      const attachMode =
        body.attachFormat ??
        (formatToUse === "carousel"
          ? "carousel"
          : formatToUse === "infographic"
            ? "infographic"
            : "none");

      let media: PublishMediaAttachment | undefined;
      if (attachMode === "carousel" && slidesToUse.length > 0) {
        media = {
          kind: "document",
          bytes: buildCarouselPdfBytes(slidesToUse, themeToUse),
          mimeType: "application/pdf",
          title:
            slidesToUse[0]?.headline.slice(0, 80) || "DraftLedger Carousel",
        };
      } else if (attachMode === "infographic") {
        if (body.infographicPngBase64) {
          const cleanB64 = body.infographicPngBase64.replace(
            /^data:image\/png;base64,/,
            ""
          );
          media = {
            kind: "image",
            bytes: new Uint8Array(Buffer.from(cleanB64, "base64")),
            mimeType: "image/png",
            title:
              infographicToUse.title.slice(0, 80) || "DraftLedger Infographic",
          };
        } else if (infographicToUse) {
          media = {
            kind: "document",
            bytes: buildInfographicPdfBytes(infographicToUse),
            mimeType: "application/pdf",
            title:
              infographicToUse.title.slice(0, 80) || "DraftLedger Infographic",
          };
        }
      }

      const published = await publishToLinkedIn(
        existingDb.linkedin,
        textToPublish,
        media
      );

      const updated = await mutateDb((state) => {
        const draft = state.drafts.find((d) => d.id === id);
        if (!draft) return null;
        const now = new Date().toISOString();
        draft.postText = textToPublish;
        draft.carouselSlides = slidesToUse;
        draft.carouselTheme = themeToUse;
        draft.infographic = infographicToUse;
        draft.preferredFormat = formatToUse;
        draft.groundedSegments = evaluateGrounding(
          textToPublish,
          draft.take,
          draft.sources,
          draft.topic
        );
        draft.approvedAt = draft.approvedAt || now;
        draft.status = "published";
        draft.publishedAt = now;
        draft.publishedPostUrn = published.postUrn;
        draft.publishedMode = published.mode;
        draft.publishedAttachment = published.attachment;
        draft.scheduleError = undefined;
        draft.scheduleAttemptAt = undefined;
        draft.updatedAt = now;
        return draft;
      });

      return NextResponse.json({ draft: updated });
    }

    const updated = await mutateDb((state) => {
      const draft = state.drafts.find((d) => d.id === id);
      if (!draft) return null;
      const now = new Date().toISOString();

      let contentEdited = false;

      if (typeof body.postText === "string" && body.postText !== draft.postText) {
        draft.postText = body.postText;
        draft.groundedSegments = evaluateGrounding(
          body.postText,
          draft.take,
          draft.sources,
          draft.topic
        );
        contentEdited = true;
      }

      if (typeof body.includeSourcesFooter === "boolean") {
        draft.includeSourcesFooter = body.includeSourcesFooter;
        if (typeof body.postText !== "string") {
          draft.postText = applySourcesFooter(
            draft.postText,
            draft.sources,
            body.includeSourcesFooter
          );
          draft.groundedSegments = evaluateGrounding(
            draft.postText,
            draft.take,
            draft.sources,
            draft.topic
          );
        }
        contentEdited = true;
      }

      if (Array.isArray(body.carouselSlides)) {
        draft.carouselSlides = body.carouselSlides;
        contentEdited = true;
      }

      if (body.carouselTheme) {
        draft.carouselTheme = body.carouselTheme;
      }

      if (body.infographic) {
        draft.infographic = body.infographic;
        contentEdited = true;
      }

      if (body.preferredFormat) {
        draft.preferredFormat = body.preferredFormat;
      }

      if (body.scheduledFor !== undefined) {
        if (body.scheduledFor) {
          const parsedMs = new Date(body.scheduledFor).getTime();
          if (Number.isNaN(parsedMs)) {
            throw new Error("Invalid scheduled date/time.");
          }
          draft.scheduledFor = new Date(parsedMs).toISOString();
        } else {
          draft.scheduledFor = undefined;
        }
      }

      if (contentEdited && draft.status !== "published") {
        draft.status = "draft";
        draft.approvedAt = undefined;
        draft.scheduleError = undefined;
      }

      if (body.action === "approve") {
        draft.status = "approved";
        draft.approvedAt = now;
        draft.scheduleError = undefined;
        draft.scheduleAttemptAt = undefined;
      } else if (body.action === "unapprove") {
        draft.status = "draft";
        draft.approvedAt = undefined;
        draft.scheduleError = undefined;
        draft.scheduleAttemptAt = undefined;
      } else if (body.action === "unschedule") {
        draft.status = draft.approvedAt ? "approved" : "draft";
        draft.scheduledFor = undefined;
        draft.scheduleError = undefined;
        draft.scheduleAttemptAt = undefined;
      } else if (body.action === "schedule") {
        if (!draft.approvedAt && !body.confirmApproved) {
          throw new Error(
            "Please approve the draft before queuing it for schedule."
          );
        }
        if (!draft.scheduledFor) {
          throw new Error("Please pick a scheduled date and time.");
        }
        const scheduledMs = new Date(draft.scheduledFor).getTime();
        if (Number.isNaN(scheduledMs)) {
          throw new Error("Please pick a valid scheduled date and time.");
        }
        if (scheduledMs <= Date.now()) {
          throw new Error(
            "Scheduled date and time must be in the future. Pick a future time (for example 9:00 PM is evening), or click Publish now to post immediately."
          );
        }
        draft.approvedAt = draft.approvedAt || now;
        draft.status = "scheduled";
        draft.scheduleError = undefined;
        draft.scheduleAttemptAt = undefined;
      }

      draft.updatedAt = now;
      return draft;
    });

    return NextResponse.json({ draft: updated });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Could not update draft.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  await mutateDb((state) => {
    state.drafts = state.drafts.filter((d) => d.id !== id);
  });
  return NextResponse.json({ ok: true });
}
