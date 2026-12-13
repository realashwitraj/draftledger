"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  Loader2,
  RefreshCw,
  Send,
  Trash2,
} from "lucide-react";
import type { ContentDraft, LinkedInConnection } from "@/lib/types";
import { renderInfographicSpecToPngBase64 } from "@/lib/infographic-client-png";

function toLocalInputString(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function nextWeekdaySlot(targetDay: number, hour: number, minute: number): string {
  const now = new Date();
  const d = new Date(now);
  const diff = (targetDay + 7 - d.getDay()) % 7 || 7;
  d.setDate(d.getDate() + diff);
  d.setHours(hour, minute, 0, 0);
  return toLocalInputString(d);
}

function toDatetimeLocalValue(iso?: string): string {
  if (!iso) return nextWeekdaySlot(2, 9, 0);
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return nextWeekdaySlot(2, 9, 0);
  return toLocalInputString(d);
}

export function WeeklyScheduleQueue({
  drafts,
  activeDraftId,
  linkedin,
  onSelectDraft,
  onDraftAction,
  onDeleteDraft,
  onRunQueueNow,
  onOpenLinkedInConnect,
}: {
  drafts: ContentDraft[];
  activeDraftId: string | null;
  linkedin: LinkedInConnection;
  onSelectDraft: (id: string) => void;
  onDraftAction: (
    id: string,
    payload: Record<string, unknown>
  ) => Promise<void>;
  onDeleteDraft: (id: string) => Promise<void>;
  onRunQueueNow: () => Promise<void>;
  onOpenLinkedInConnect: () => void;
}) {
  const [slotMap, setSlotMap] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [runningQueue, setRunningQueue] = useState(false);

  const scheduledDrafts = drafts.filter((d) => d.status === "scheduled");

  async function runAction(id: string, payload: Record<string, unknown>) {
    setBusyId(id);
    try {
      await onDraftAction(id, payload);
    } finally {
      setBusyId(null);
    }
  }

  async function handlePublishNow(draft: ContentDraft) {
    setBusyId(draft.id);
    try {
      let infographicPngBase64: string | undefined;
      if (draft.preferredFormat === "infographic" && draft.infographic) {
        infographicPngBase64 =
          (await renderInfographicSpecToPngBase64(draft.infographic)) ||
          undefined;
      }
      await onDraftAction(draft.id, {
        action: "publish_now",
        confirmApproved: true,
        ...(infographicPngBase64 ? { infographicPngBase64 } : {}),
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleQueue(draftId: string, slotValue: string) {
    const parsed = new Date(slotValue);
    if (Number.isNaN(parsed.getTime())) {
      await runAction(draftId, {
        action: "schedule",
        confirmApproved: true,
        scheduledFor: new Date(Date.now() + 60_000).toISOString(),
      });
      return;
    }
    await runAction(draftId, {
      action: "schedule",
      confirmApproved: true,
      scheduledFor: parsed.toISOString(),
    });
  }

  async function triggerRunQueue() {
    setRunningQueue(true);
    try {
      await onRunQueueNow();
    } finally {
      setRunningQueue(false);
    }
  }

  return (
    <section className="card-elevated p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
        <div>
          <h2 className="font-serif text-2xl leading-tight text-foreground">
            Approval Gate &amp; Weekly Queue
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-full border border-line bg-background px-3 py-1 font-mono">
            {drafts.filter((d) => d.status === "draft").length} awaiting review
          </span>
          <span className="rounded-full bg-ok/10 px-3 py-1 font-mono text-ok">
            {scheduledDrafts.length} scheduled
          </span>
          <span className="rounded-full bg-accent-soft px-3 py-1 font-mono text-accent">
            {drafts.filter((d) => d.status === "published").length} published
          </span>
          {scheduledDrafts.length > 0 && linkedin.connected && (
            <button
              type="button"
              disabled={runningQueue}
              onClick={triggerRunQueue}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1 font-semibold text-foreground hover:border-accent disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3 w-3 ${runningQueue ? "animate-spin" : ""}`}
              />
              {runningQueue ? "Checking queue…" : "Run due posts now"}
            </button>
          )}
        </div>
      </div>

      {drafts.length > 0 && !linkedin.connected && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-accent/35 bg-accent-soft px-4 py-3 text-xs">
          <div className="flex items-center gap-2 text-foreground">
            <AlertTriangle className="h-4 w-4 shrink-0 text-accent" />
            <span>
              LinkedIn is not connected, so DraftLedger cannot publish
              {scheduledDrafts.length > 0
                ? ` your ${scheduledDrafts.length} scheduled post${scheduledDrafts.length === 1 ? "" : "s"}`
                : " these posts"}
              . You can still write and edit everything here: copy the text or
              download the carousel PDF / infographic and post it on LinkedIn
              yourself, or connect LinkedIn to publish from here.
            </span>
          </div>
          <button
            type="button"
            onClick={onOpenLinkedInConnect}
            className="cursor-pointer rounded-lg bg-link px-3 py-1.5 font-semibold text-background"
          >
            Connect LinkedIn
          </button>
        </div>
      )}

      {drafts.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-line bg-background/60 p-6 text-center text-xs text-muted">
          No drafts in your queue yet. Enter a take above and click Generate
          Grounded Drafts to create your first post, carousel, and infographic.
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          {drafts.map((draft) => {
            const isSelected = draft.id === activeDraftId;
            const slotValue =
              slotMap[draft.id] ?? toDatetimeLocalValue(draft.scheduledFor);
            const isBusy = busyId === draft.id;

            const statusPill =
              draft.status === "published"
                ? {
                    label: "✓ Published",
                    cls: "text-link bg-accent-soft",
                  }
                : draft.status === "scheduled"
                  ? {
                      label: draft.scheduleError
                        ? "⚠ Scheduled (Retry Pending)"
                        : "✓ Scheduled",
                      cls: draft.scheduleError
                        ? "text-danger bg-danger/10"
                        : "text-ok bg-ok/10",
                    }
                  : draft.status === "approved"
                    ? {
                        label: "✓ Approved",
                        cls: "text-ok bg-ok/10",
                      }
                    : {
                        label: "Waiting for your approval",
                        cls: "text-accent bg-accent-soft",
                      };

            return (
              <div
                key={draft.id}
                className={`card-hover rounded-xl border p-4 ${
                  isSelected
                    ? "border-accent bg-background"
                    : "border-line bg-background/60 hover:border-rule"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onSelectDraft(draft.id)}
                    className="min-w-0 flex-1 cursor-pointer text-left"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusPill.cls}`}
                      >
                        {statusPill.label}
                      </span>
                      <span className="font-mono text-[11px] font-medium text-muted">
                        {draft.persona} · {draft.preferredFormat} ·{" "}
                        {draft.sources.length} source
                        {draft.sources.length === 1 ? "" : "s"}
                      </span>
                      {draft.status === "scheduled" && draft.scheduledFor && (
                        <span className="font-mono text-[10px] text-ok">
                          Due:{" "}
                          {new Date(draft.scheduledFor).toLocaleString()}
                        </span>
                      )}
                    </div>
                    <p className="mt-2 line-clamp-2 text-sm font-medium leading-snug text-foreground">
                      {draft.postText.split("\n")[0] || draft.take}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteDraft(draft.id)}
                    aria-label="Delete draft"
                    className="cursor-pointer rounded-lg border border-line p-1.5 text-muted hover:border-danger hover:text-danger"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                {draft.scheduleError && draft.status === "scheduled" && (
                  <div className="mt-3 rounded-lg border border-danger/35 bg-danger/10 px-3 py-2 text-xs text-danger">
                    <p className="font-semibold">
                      Scheduled publish attempt failed: {draft.scheduleError}
                    </p>
                    {draft.scheduleAttemptAt && (
                      <p className="mt-0.5 font-mono text-[10px] opacity-80">
                        Last attempted{" "}
                        {new Date(draft.scheduleAttemptAt).toLocaleString()}
                      </p>
                    )}
                  </div>
                )}

                {draft.status === "published" ? (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2.5 text-xs text-muted">
                    <span>
                      Published{" "}
                      {draft.publishedAt
                        ? new Date(draft.publishedAt).toLocaleString()
                        : ""}
                    </span>
                    <span className="font-mono text-[11px] text-link">
                      {draft.publishedPostUrn} ({draft.publishedMode}
                      {draft.publishedAttachment &&
                      draft.publishedAttachment !== "none"
                        ? ` · ${draft.publishedAttachment}`
                        : ""}
                      )
                    </span>
                  </div>
                ) : (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-muted" />
                        <input
                          type="datetime-local"
                          value={slotValue}
                          onChange={(e) =>
                            setSlotMap((prev) => ({
                              ...prev,
                              [draft.id]: e.target.value,
                            }))
                          }
                          className="rounded-lg border border-line bg-surface px-2.5 py-1 text-xs outline-none focus:border-accent"
                        />
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {[
                          { label: "Tue 9am", day: 2, hour: 9, min: 0 },
                          { label: "Thu 9am", day: 4, hour: 9, min: 0 },
                          { label: "Fri 10:30", day: 5, hour: 10, min: 30 },
                        ].map((preset) => (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() =>
                              setSlotMap((prev) => ({
                                ...prev,
                                [draft.id]: nextWeekdaySlot(
                                  preset.day,
                                  preset.hour,
                                  preset.min
                                ),
                              }))
                            }
                            className="cursor-pointer rounded-md border border-line bg-surface px-2 py-1 text-[10px] font-medium text-muted hover:text-foreground"
                          >
                            {preset.label}
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() =>
                            setSlotMap((prev) => ({
                              ...prev,
                              [draft.id]: toLocalInputString(
                                new Date(Date.now() + 60_000)
                              ),
                            }))
                          }
                          className="cursor-pointer rounded-md border border-line bg-surface px-2 py-1 text-[10px] font-medium text-muted hover:text-foreground"
                        >
                          +1 min
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {draft.status === "draft" && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            runAction(draft.id, { action: "approve" })
                          }
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-medium hover:border-ok disabled:opacity-60"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 text-ok" />
                          Approve
                        </button>
                      )}

                      {draft.status === "scheduled" && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            runAction(draft.id, { action: "unschedule" })
                          }
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-medium text-muted hover:text-foreground disabled:opacity-60"
                        >
                          Unschedule
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleQueue(draft.id, slotValue)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-foreground px-3 py-1.5 text-xs font-semibold text-background disabled:opacity-60"
                      >
                        <Clock className="h-3.5 w-3.5" />
                        {draft.status === "scheduled"
                          ? "Update schedule"
                          : "Approve & Queue"}
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          if (!linkedin.connected) {
                            onOpenLinkedInConnect();
                            return;
                          }
                          void handlePublishNow(draft);
                        }}
                        title={
                          linkedin.connected
                            ? `Publish ${draft.preferredFormat} now to LinkedIn`
                            : "Connect LinkedIn first"
                        }
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-link px-3 py-1.5 text-xs font-semibold text-background disabled:opacity-50"
                      >
                        {isBusy ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Send className="h-3.5 w-3.5" />
                        )}
                        {linkedin.connected
                          ? "Publish now"
                          : "Connect to Publish"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
