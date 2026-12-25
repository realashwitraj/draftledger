import { NextResponse } from "next/server";
import { currentWorkspaceId, mutateDb, readDb } from "@/lib/store";
import { applySourcesFooter, evaluateGrounding } from "@/lib/generator";
import { assertPostLength } from "@/lib/linkedin";
import { ensureSchedulerRunning, publishDraft } from "@/lib/scheduler";
import { wakeWhenDue } from "@/lib/wake";
import type {
  CarouselSlide,
  CarouselTheme,
  ContentDraft,
  FormatTab,
  InfographicSpec,
} from "@/lib/types";

export const maxDuration = 60;

// The queued PNG is large and only the server needs it.
const withoutPng = (draft: ContentDraft) => ({
  ...draft,
  scheduledInfographicPng: undefined,
});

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

      const published = await publishDraft(id, {
        // Only fields the editor actually sent, so an absent one keeps its saved value.
        edits: {
          ...(body.postText !== undefined && { postText: body.postText }),
          ...(body.carouselSlides && { carouselSlides: body.carouselSlides }),
          ...(body.carouselTheme && { carouselTheme: body.carouselTheme }),
          ...(body.infographic && { infographic: body.infographic }),
          ...(body.preferredFormat && {
            preferredFormat: body.preferredFormat,
          }),
        },
        attachFormat: body.attachFormat,
        infographicPng: body.infographicPngBase64,
      });
      if (!published) {
        return NextResponse.json(
          { error: "This post is already published, or is being published now." },
          { status: 409 }
        );
      }
      return NextResponse.json({ draft: withoutPng(published) });
    }

    // Before saving, so a post never looks scheduled when nothing will send it.
    if (body.action === "schedule" || body.scheduledFor) {
      await wakeWhenDue(
        await currentWorkspaceId(),
        body.scheduledFor ?? existingDraft.scheduledFor ?? ""
      );
    }

    const updated = await mutateDb((state) => {
      const draft = state.drafts.find((d) => d.id === id);
      if (!draft) return null;
      const now = new Date().toISOString();

      // The page can be seconds behind the scheduler; re-queuing a live post would post it twice.
      if (body.action && draft.status === "published") {
        throw new Error("This post is already published to LinkedIn.");
      }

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
        assertPostLength(draft.postText);
        draft.approvedAt = draft.approvedAt || now;
        draft.status = "scheduled";
        draft.scheduleError = undefined;
        draft.scheduleAttemptAt = undefined;
      }

      // Kept only while queued, and only for the version the author approved.
      draft.scheduledInfographicPng =
        draft.status !== "scheduled"
          ? undefined
          : (body.infographicPngBase64 ?? draft.scheduledInfographicPng);

      draft.updatedAt = now;
      return withoutPng(draft);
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
