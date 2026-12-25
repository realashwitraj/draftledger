import {
  claimPublish,
  currentWorkspaceId,
  mutateDb,
  readDb,
  usesHostedStore,
} from "./store";
import { evaluateGrounding } from "./generator";
import type { AutoSend, ContentDraft } from "./types";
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

// Vercel freezes the app between requests, so there wake.ts does the timer's job. With Redis
// elsewhere, something has to call /api/cron/publish (see the README).
export const autoSend: AutoSend = process.env.VERCEL
  ? "queue"
  : usesHostedStore
    ? "off"
    : "timer";

export function ensureSchedulerRunning(): void {
  if (autoSend !== "timer" || typeof setInterval !== "function") return;
  if (g.__draftledgerSchedulerTimer) return;

  const timer = setInterval(() => {
    void sweepDueScheduledDraftsWithReport().catch(() => undefined);
  }, 10_000);

  if (typeof timer === "object" && "unref" in timer && typeof timer.unref === "function") {
    timer.unref();
  }
  g.__draftledgerSchedulerTimer = timer;
}

// LinkedIn caps API calls per member per day, so a failing post must not retry on every 10s tick.
const RETRY_AFTER_MS = 10 * 60_000;

type PublishEdits = Partial<
  Pick<
    ContentDraft,
    | "postText"
    | "carouselSlides"
    | "carouselTheme"
    | "infographic"
    | "preferredFormat"
  >
>;

function buildMedia(
  draft: ContentDraft,
  format: "none" | "carousel" | "infographic",
  infographicPng?: string
): PublishMediaAttachment | undefined {
  if (format === "carousel" && draft.carouselSlides.length > 0) {
    return {
      kind: "document",
      bytes: buildCarouselPdfBytes(draft.carouselSlides, draft.carouselTheme),
      mimeType: "application/pdf",
      title:
        draft.carouselSlides[0]?.headline.slice(0, 80) ||
        "DraftLedger Carousel",
    };
  }
  if (format === "infographic" && draft.infographic) {
    const title =
      draft.infographic.title?.slice(0, 80) || "DraftLedger Infographic";
    if (infographicPng) {
      return {
        kind: "image",
        bytes: new Uint8Array(
          Buffer.from(
            infographicPng.replace(/^data:image\/png;base64,/, ""),
            "base64"
          )
        ),
        mimeType: "image/png",
        title,
      };
    }
    return {
      kind: "document",
      bytes: buildInfographicPdfBytes(draft.infographic),
      mimeType: "application/pdf",
      title,
    };
  }
  return undefined;
}

/**
 * The only path that posts a draft to LinkedIn. Returns null, posting nothing, when the draft
 * is already published, being published, or (scheduledOnly) no longer queued.
 */
export async function publishDraft(
  id: string,
  options: {
    edits?: PublishEdits;
    attachFormat?: "none" | "carousel" | "infographic";
    infographicPng?: string;
    scheduledOnly?: boolean;
  } = {}
): Promise<ContentDraft | null> {
  const release = await claimPublish(id);
  if (!release) return null;
  let sent = false;
  try {
    // Read inside the claim: the caller's copy may predate another publish.
    const db = await readDb();
    const saved = db.drafts.find((d) => d.id === id);
    if (!saved || saved.status === "published") return null;
    if (options.scheduledOnly && saved.status !== "scheduled") return null;

    const draft: ContentDraft = { ...saved, ...options.edits };
    const format =
      options.attachFormat ??
      (draft.preferredFormat === "post" ? "none" : draft.preferredFormat);
    const result = await publishToLinkedIn(
      db.linkedin,
      draft.postText,
      buildMedia(
        draft,
        format,
        options.infographicPng ?? draft.scheduledInfographicPng
      )
    );
    sent = true;

    const now = new Date().toISOString();
    const published: ContentDraft = {
      ...draft,
      groundedSegments: evaluateGrounding(
        draft.postText,
        draft.take,
        draft.sources,
        draft.topic
      ),
      status: "published",
      approvedAt: draft.approvedAt || now,
      publishedAt: now,
      publishedPostUrn: result.postUrn,
      publishedMode: result.mode,
      publishedAttachment: result.attachment,
      scheduleError: undefined,
      scheduleAttemptAt: undefined,
      scheduledInfographicPng: undefined,
      updatedAt: now,
    };
    // It is live now, so record it even if the draft was edited while it was being sent.
    await mutateDb((state) => {
      const target = state.drafts.find((d) => d.id === id);
      if (target) Object.assign(target, published);
    });
    return published;
  } finally {
    await release(sent);
  }
}

async function runSweep(force: boolean): Promise<SweepResult> {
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
      new Date(d.scheduledFor!).getTime() <= nowMs &&
      (force ||
        !d.scheduleAttemptAt ||
        nowMs - new Date(d.scheduleAttemptAt).getTime() >= RETRY_AFTER_MS)
  );

  let publishedCount = 0;
  let failedCount = 0;
  const errors: Array<{ draftId: string; error: string }> = [];

  for (const draft of due) {
    try {
      if (await publishDraft(draft.id, { scheduledOnly: true })) {
        publishedCount++;
      }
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

/** force retries failed posts at once: a person asked, or LinkedIn was just reconnected. */
export async function sweepDueScheduledDraftsWithReport(
  force = false
): Promise<SweepResult> {
  // One sweep at a time per workspace, so two visitors never share each other's result.
  const ws = await currentWorkspaceId();
  const active = (g.__draftledgerActiveSweeps ??= new Map());
  const running = active.get(ws);
  if (running && !force) return running;
  const promise = runSweep(force).finally(() => active.delete(ws));
  active.set(ws, promise);
  return promise;
}

export async function sweepDueScheduledDrafts(force = false): Promise<number> {
  const result = await sweepDueScheduledDraftsWithReport(force);
  return result.publishedCount;
}
