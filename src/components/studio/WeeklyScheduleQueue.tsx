"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  Info,
  Loader2,
  RefreshCw,
  Send,
  Trash2,
} from "lucide-react";
import type { AutoSend, ContentDraft, LinkedInConnection } from "@/lib/types";
import { renderInfographicSpecToPngBase64 } from "@/lib/infographic-client-png";

const AUTO_SEND_NOTE: Record<AutoSend, string> = {
  queue: "Your posts go out at the time you picked, even if you close this tab.",
  timer:
    "Your posts go out at the time you picked, even if you close this tab. Just keep your copy of DraftLedger running.",
  off: "Keep this tab open: your posts go out at the time you picked only while it is. You can also press “Run due posts now” once a post is due.",
};

interface SlotParts {
  date: string; // YYYY-MM-DD in local browser time
  hour12: number; // 1..12
  minute: number; // 0..59
  period: "AM" | "PM";
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function dateToParts(d: Date): SlotParts {
  const h24 = d.getHours();
  const period: "AM" | "PM" = h24 >= 12 ? "PM" : "AM";
  const hour12 = h24 % 12 || 12;
  return {
    date: `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`,
    hour12,
    minute: d.getMinutes(),
    period,
  };
}

function partsToDate(parts: SlotParts): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(parts.date.trim());
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;

  let h24 = parts.hour12 % 12;
  if (parts.period === "PM") h24 += 12;

  const constructed = new Date(year, month - 1, day, h24, parts.minute, 0, 0);
  if (
    Number.isNaN(constructed.getTime()) ||
    constructed.getFullYear() !== year ||
    constructed.getMonth() !== month - 1 ||
    constructed.getDate() !== day
  ) {
    return null;
  }
  return constructed;
}

function todayLocalDateStr(): string {
  const now = new Date();
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
}

function defaultFutureSlot(): SlotParts {
  const now = new Date();
  const tonight9pm = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    21,
    0,
    0,
    0
  );
  if (tonight9pm.getTime() - now.getTime() > 10 * 60_000) {
    return dateToParts(tonight9pm);
  }
  const tomorrow9am = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
    9,
    0,
    0,
    0
  );
  return dateToParts(tomorrow9am);
}

function nextWeekdaySlot(targetDay: number, hour24: number, minute: number): SlotParts {
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour24, minute, 0, 0);
  const diff = (targetDay + 7 - d.getDay()) % 7;
  d.setDate(d.getDate() + diff);
  if (d.getTime() <= now.getTime() + 60_000) {
    d.setDate(d.getDate() + 7);
  }
  return dateToParts(d);
}

function eveningSlot(): { label: string; parts: SlotParts } {
  const now = new Date();
  const today9pm = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 21, 0, 0, 0);
  if (today9pm.getTime() > now.getTime() + 5 * 60_000) {
    return { label: "Tonight 9pm", parts: dateToParts(today9pm) };
  }
  const tomorrow9pm = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
    21,
    0,
    0,
    0
  );
  return { label: "Tomorrow 9pm", parts: dateToParts(tomorrow9pm) };
}

function initialSlotForDraft(iso?: string): SlotParts {
  if (!iso) return defaultFutureSlot();
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return defaultFutureSlot();
  return dateToParts(d);
}

function formatRelativeDelta(targetMs: number, nowMs: number): string {
  const diffMs = targetMs - nowMs;
  if (diffMs <= 0) return "in the past";
  const totalMin = Math.round(diffMs / 60_000);
  if (totalMin < 60) return `in ${totalMin}m`;
  const hours = Math.floor(totalMin / 60);
  const mins = totalMin % 60;
  if (hours < 24) return mins > 0 ? `in ${hours}h ${mins}m` : `in ${hours}h`;
  const days = Math.floor(hours / 24);
  const remHours = hours % 24;
  return remHours > 0 ? `in ${days}d ${remHours}h` : `in ${days}d`;
}

export function WeeklyScheduleQueue({
  drafts,
  activeDraftId,
  linkedin,
  autoSend,
  onSelectDraft,
  onDraftAction,
  onDeleteDraft,
  onRunQueueNow,
  onOpenLinkedInConnect,
}: {
  drafts: ContentDraft[];
  activeDraftId: string | null;
  linkedin: LinkedInConnection;
  autoSend: AutoSend;
  onSelectDraft: (id: string) => void;
  onDraftAction: (
    id: string,
    payload: Record<string, unknown>
  ) => Promise<void>;
  onDeleteDraft: (id: string) => Promise<void>;
  onRunQueueNow: () => Promise<void>;
  onOpenLinkedInConnect: () => void;
}) {
  const [slotMap, setSlotMap] = useState<Record<string, SlotParts>>({});
  const [slotErrors, setSlotErrors] = useState<Record<string, string | null>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [runningQueue, setRunningQueue] = useState(false);
  const [nowTickMs, setNowTickMs] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNowTickMs(Date.now()), 15_000);
    return () => clearInterval(id);
  }, []);

  const scheduledDrafts = drafts.filter((d) => d.status === "scheduled");

  async function runAction(id: string, payload: Record<string, unknown>) {
    setBusyId(id);
    try {
      await onDraftAction(id, payload);
    } finally {
      setBusyId(null);
    }
  }

  // The server cannot draw the infographic, so it is rendered here for both
  // publishing now and publishing later.
  async function runPublishAction(
    draft: ContentDraft,
    payload: Record<string, unknown>
  ) {
    setBusyId(draft.id);
    try {
      const infographicPngBase64 =
        draft.preferredFormat === "infographic"
          ? await renderInfographicSpecToPngBase64(draft.infographic)
          : null;
      await onDraftAction(draft.id, {
        ...payload,
        confirmApproved: true,
        ...(infographicPngBase64 ? { infographicPngBase64 } : {}),
      });
    } finally {
      setBusyId(null);
    }
  }

  function updateSlot(draftId: string, next: SlotParts) {
    setSlotMap((prev) => ({ ...prev, [draftId]: next }));
    setSlotErrors((prev) => ({ ...prev, [draftId]: null }));
  }

  async function handleQueue(draft: ContentDraft, parts: SlotParts) {
    const draftId = draft.id;
    const parsed = partsToDate(parts);
    if (!parsed) {
      setSlotErrors((prev) => ({
        ...prev,
        [draftId]: "Choose a valid date and time before scheduling.",
      }));
      return;
    }
    if (parsed.getTime() <= Date.now()) {
      setSlotErrors((prev) => ({
        ...prev,
        [draftId]:
          "That date & time is already in the past. Pick a future time (or click Publish now to post immediately).",
      }));
      return;
    }
    setSlotErrors((prev) => ({ ...prev, [draftId]: null }));
    await runPublishAction(draft, {
      action: "schedule",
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

  const todayMinDate = todayLocalDateStr();
  const eveningPreset = eveningSlot();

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

      {scheduledDrafts.length > 0 && (
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-line bg-background/80 px-4 py-2.5 text-xs text-muted">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-link" />
          <span>
            {AUTO_SEND_NOTE[autoSend]} LinkedIn&apos;s own
            &ldquo;Scheduled&rdquo; tab stays empty until then.
          </span>
        </div>
      )}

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
            const slot = slotMap[draft.id] ?? initialSlotForDraft(draft.scheduledFor);
            const resolvedDate = partsToDate(slot);
            const resolvedMs = resolvedDate ? resolvedDate.getTime() : NaN;
            const isPast = Number.isNaN(resolvedMs) || resolvedMs <= nowTickMs;
            const isBusy = busyId === draft.id;
            const slotError = slotErrors[draft.id];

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
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${statusPill.cls}`}
                      >
                        {statusPill.label}
                      </span>
                      <span className="font-mono text-[12px] font-medium text-muted">
                        {draft.persona} · {draft.preferredFormat} ·{" "}
                        {draft.sources.length} source
                        {draft.sources.length === 1 ? "" : "s"}
                      </span>
                      {draft.status === "scheduled" && draft.scheduledFor && (
                        <span className="font-mono text-[12px] text-ok">
                          Queued for{" "}
                          {new Date(draft.scheduledFor).toLocaleString()} (
                          {formatRelativeDelta(
                            new Date(draft.scheduledFor).getTime(),
                            nowTickMs
                          )}
                          )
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
                      <p className="mt-0.5 font-mono text-[12px] opacity-80">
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
                    <span className="font-mono text-[12px] text-link">
                      {draft.publishedPostUrn} ({draft.publishedMode}
                      {draft.publishedAttachment &&
                      draft.publishedAttachment !== "none"
                        ? ` · ${draft.publishedAttachment}`
                        : ""}
                      )
                    </span>
                  </div>
                ) : (
                  <div className="mt-3 space-y-2.5 border-t border-line pt-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-1.5">
                          <Calendar className="h-3.5 w-3.5 shrink-0 text-muted" />
                          <input
                            type="date"
                            aria-label="Schedule date"
                            min={todayMinDate}
                            value={slot.date}
                            onChange={(e) => {
                              if (e.target.value) {
                                updateSlot(draft.id, {
                                  ...slot,
                                  date: e.target.value,
                                });
                              }
                            }}
                            className="bg-transparent font-mono text-xs text-foreground outline-none"
                          />
                          <span className="text-muted">·</span>
                          <select
                            aria-label="Schedule hour"
                            value={slot.hour12}
                            onChange={(e) =>
                              updateSlot(draft.id, {
                                ...slot,
                                hour12: Number(e.target.value),
                              })
                            }
                            className="cursor-pointer rounded bg-background px-1.5 py-0.5 font-mono text-xs text-foreground outline-none"
                          >
                            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((h) => (
                              <option key={h} value={h}>
                                {h}
                              </option>
                            ))}
                          </select>
                          <span className="font-mono text-xs text-muted">:</span>
                          <select
                            aria-label="Schedule minute"
                            value={slot.minute}
                            onChange={(e) =>
                              updateSlot(draft.id, {
                                ...slot,
                                minute: Number(e.target.value),
                              })
                            }
                            className="cursor-pointer rounded bg-background px-1.5 py-0.5 font-mono text-xs text-foreground outline-none"
                          >
                            {Array.from({ length: 60 }, (_, m) => (
                              <option key={m} value={m}>
                                {pad2(m)}
                              </option>
                            ))}
                          </select>
                          <div
                            role="group"
                            aria-label="AM or PM"
                            className="ml-0.5 inline-flex overflow-hidden rounded border border-line bg-background text-[12px] font-semibold"
                          >
                            {(["AM", "PM"] as const).map((periodOpt) => (
                              <button
                                key={periodOpt}
                                type="button"
                                aria-pressed={slot.period === periodOpt}
                                onClick={() =>
                                  updateSlot(draft.id, {
                                    ...slot,
                                    period: periodOpt,
                                  })
                                }
                                className={`cursor-pointer px-2 py-0.5 transition-colors ${
                                  slot.period === periodOpt
                                    ? "bg-accent text-accent-ink"
                                    : "text-muted hover:text-foreground"
                                }`}
                              >
                                {periodOpt}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-1">
                          <button
                            type="button"
                            onClick={() => updateSlot(draft.id, eveningPreset.parts)}
                            className="cursor-pointer rounded-md border border-line bg-surface px-2 py-1 text-[12px] font-medium text-muted hover:text-foreground"
                          >
                            {eveningPreset.label}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const n = new Date();
                              const tmr = new Date(
                                n.getFullYear(),
                                n.getMonth(),
                                n.getDate() + 1,
                                9,
                                0,
                                0,
                                0
                              );
                              updateSlot(draft.id, dateToParts(tmr));
                            }}
                            className="cursor-pointer rounded-md border border-line bg-surface px-2 py-1 text-[12px] font-medium text-muted hover:text-foreground"
                          >
                            Tomorrow 9am
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateSlot(draft.id, nextWeekdaySlot(2, 9, 0))
                            }
                            className="cursor-pointer rounded-md border border-line bg-surface px-2 py-1 text-[12px] font-medium text-muted hover:text-foreground"
                          >
                            Tue 9am
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateSlot(draft.id, nextWeekdaySlot(4, 9, 0))
                            }
                            className="cursor-pointer rounded-md border border-line bg-surface px-2 py-1 text-[12px] font-medium text-muted hover:text-foreground"
                          >
                            Thu 9am
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateSlot(
                                draft.id,
                                dateToParts(new Date(Date.now() + 2 * 60_000))
                              )
                            }
                            className="cursor-pointer rounded-md border border-line bg-surface px-2 py-1 text-[12px] font-medium text-muted hover:text-foreground"
                          >
                            +2 min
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
                          onClick={() => handleQueue(draft, slot)}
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
                            void runPublishAction(draft, { action: "publish_now" });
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

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
                      {resolvedDate && !isPast ? (
                        <span className="font-mono text-ok">
                          Will schedule for {resolvedDate.toLocaleString()} (
                          {formatRelativeDelta(resolvedMs, nowTickMs)})
                        </span>
                      ) : (
                        <span className="font-mono text-danger">
                          {resolvedDate
                            ? `Selected time (${resolvedDate.toLocaleString()}) is in the past — choose a future time (e.g. Tonight 9pm) or click Publish now.`
                            : "Invalid calendar date."}
                        </span>
                      )}
                      {slotError && (
                        <span className="font-semibold text-danger">
                          {slotError}
                        </span>
                      )}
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
