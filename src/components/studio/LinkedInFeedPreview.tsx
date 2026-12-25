"use client";

import { useState } from "react";
import type { ContentDraft, LinkedInConnection } from "@/lib/types";

export function LinkedInFeedPreview({
  draft,
  linkedin,
}: {
  draft: ContentDraft;
  linkedin: LinkedInConnection;
}) {
  const [expanded, setExpanded] = useState(false);

  const authorName = linkedin.connected
    ? linkedin.name || "Connected Member"
    : "Ashwit Raj (Preview)";
  const authorHeadline = linkedin.connected
    ? linkedin.headline || "LinkedIn Official API"
    : "Founder & B2B Consultant · Preview mode";
  const initials = linkedin.connected
    ? linkedin.avatarInitials || "LI"
    : "AR";

  const shouldTruncate = draft.postText.length > 220 && !expanded;
  const visibleText = shouldTruncate
    ? `${draft.postText.slice(0, 215).trimEnd()}…`
    : draft.postText;

  return (
    <div className="mx-auto max-w-xl rounded-xl border border-line bg-background p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-1 basis-56 items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent-soft font-bold text-accent">
            {initials}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold leading-tight">{authorName}</p>
            <p className="text-xs text-muted">{authorHeadline}</p>
            <p className="text-[12px] text-muted">Just now · Official API</p>
          </div>
        </div>
        <span className="shrink-0 self-start whitespace-nowrap rounded-full border border-line bg-surface px-2.5 py-0.5 font-mono text-[12px] text-muted">
          {draft.postText.length} / 3,000 chars
        </span>
      </div>

      <div className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-foreground">
        {visibleText}
        {shouldTruncate && (
          <button
            type="button"
            onClick={() => setExpanded(true)}
            className="ml-1 cursor-pointer font-medium text-muted hover:text-foreground"
          >
            see more
          </button>
        )}
      </div>

      {draft.preferredFormat === "carousel" && draft.carouselSlides[0] && (
        <div className="mt-4 rounded-xl border border-line bg-surface p-4">
          <p className="font-mono text-[12px] font-medium text-accent">
            Attached Document Carousel · {draft.carouselSlides.length} slides
          </p>
          <p className="mt-1 font-serif text-lg leading-snug">
            {draft.carouselSlides[0].headline}
          </p>
          <p className="mt-1 text-xs text-muted">
            {draft.carouselSlides[0].body}
          </p>
        </div>
      )}

      {draft.preferredFormat === "infographic" && (
        <div className="mt-4 rounded-xl border border-line bg-surface p-4">
          <p className="font-mono text-[12px] font-medium text-accent">
            Attached Infographic · PNG
          </p>
          <p className="mt-1 font-serif text-lg leading-snug">
            {draft.infographic.title}
          </p>
          <p className="mt-1 text-xs text-muted">{draft.infographic.subtitle}</p>
        </div>
      )}

      <div className="mt-4 flex items-center justify-between border-t border-line pt-2.5 text-xs text-muted">
        <span>Like · Comment · Repost · Send</span>
        <span className="font-mono text-[12px]">
          {draft.status === "published"
            ? `✓ Published (${draft.publishedPostUrn})`
            : draft.status === "scheduled"
              ? `Queued for ${new Date(draft.scheduledFor || "").toLocaleString()}`
              : draft.status === "approved"
                ? "✓ Approved"
                : "Waiting for your approval"}
        </span>
      </div>
    </div>
  );
}
