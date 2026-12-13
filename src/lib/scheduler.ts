import { currentWorkspaceId, mutateDb, readDb, usesHostedStore } from "./store";
import { publishToLinkedIn, type PublishMediaAttachment } from "./linkedin";
import { buildCarouselPdfBytes } from "./carousel-pdf";
import { buildInfographicPdfBytes } from "./infographic-pdf";

const g = globalThis as typeof globalThis & {
  __draftledgerSchedulerTimer?: ReturnType<typeof setInterval>;
  __draftledgerActiveSweeps?: Map<string, Promise<SweepResult>>;
};

export interface SweepResult {
  publishedCount: number;
  failedCount: number;
  errors: Array<{ draftId: string; error: string }>;
}

export function ensureSchedulerRunning(): void {
  // Serverless instances freeze between requests; hosted mode relies on Vercel Cron instead.
  if (usesHostedStore || typeof setInterval !== "function") return;
  if (g.__draftledgerSchedulerTimer) return;

  const timer = setInterval(() => {
    void sweepDueScheduledDraftsWithReport().catch(() => undefined);
  }, 10_000);

  if (typeof timer === "object" && "unref" in timer && typeof timer.unref === "function") {
    timer.unref();
  }
  g.__draftledgerSchedulerTimer = timer;
}

async function runSweep(): Promise<SweepResult> {
  ensureSchedulerRunning();
  const db = await readDb();
  if (!db.linkedin.connected) {
    return { publishedCount: 0, failedCount: 0, errors: [] };
  }

  const nowMs = Date.now();
  const due = db.drafts.filter(
    (d) =>
      d.status === "scheduled" &&
      Boolean(d.scheduledFor) &&
      !Number.isNaN(new Date(d.scheduledFor!).getTime()) &&
      new Date(d.scheduledFor!).getTime() <= nowMs
  );

  if (due.length === 0) {
    return { publishedCount: 0, failedCount: 0, errors: [] };
  }

  let publishedCount = 0;
  let failedCount = 0;
  const errors: Array<{ draftId: string; error: string }> = [];

  for (const draft of due) {
    try {
      let media: PublishMediaAttachment | undefined;
      if (
        draft.preferredFormat === "carousel" &&
        draft.carouselSlides.length > 0
      ) {
        media = {
          kind: "document",
          bytes: buildCarouselPdfBytes(
            draft.carouselSlides,
            draft.carouselTheme
          ),
          mimeType: "application/pdf",
          title:
            draft.carouselSlides[0]?.headline.slice(0, 80) ||
            "DraftLedger Carousel",
        };
      } else if (draft.preferredFormat === "infographic" && draft.infographic) {
        media = {
          kind: "document",
          bytes: buildInfographicPdfBytes(draft.infographic),
          mimeType: "application/pdf",
          title:
            draft.infographic.title?.slice(0, 80) ||
            "DraftLedger Infographic",
        };
      }

      const result = await publishToLinkedIn(db.linkedin, draft.postText, media);
      const nowIso = new Date().toISOString();
      await mutateDb((state) => {
        const target = state.drafts.find((item) => item.id === draft.id);
        if (target && target.status === "scheduled") {
          target.status = "published";
          target.approvedAt = target.approvedAt || nowIso;
          target.publishedAt = nowIso;
          target.publishedPostUrn = result.postUrn;
          target.publishedMode = result.mode;
          target.publishedAttachment = result.attachment;
          target.scheduleError = undefined;
          target.scheduleAttemptAt = undefined;
          target.updatedAt = nowIso;
        }
      });
      publishedCount++;
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "LinkedIn scheduled publish failed.";
      const attemptAt = new Date().toISOString();
      failedCount++;
      errors.push({ draftId: draft.id, error: msg });
      await mutateDb((state) => {
        const target = state.drafts.find((item) => item.id === draft.id);
        if (target && target.status === "scheduled") {
          target.scheduleError = msg;
          target.scheduleAttemptAt = attemptAt;
          target.updatedAt = attemptAt;
        }
      });
    }
  }

  return { publishedCount, failedCount, errors };
}

export async function sweepDueScheduledDraftsWithReport(): Promise<SweepResult> {
  // One sweep at a time per workspace, so two visitors never share each other's result.
  const ws = await currentWorkspaceId();
  const active = (g.__draftledgerActiveSweeps ??= new Map());
  const running = active.get(ws);
  if (running) return running;
  const promise = runSweep().finally(() => active.delete(ws));
  active.set(ws, promise);
  return promise;
}

export async function sweepDueScheduledDrafts(): Promise<number> {
  const result = await sweepDueScheduledDraftsWithReport();
  return result.publishedCount;
}
