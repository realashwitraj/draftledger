"use client";

import { useState } from "react";
import { ExternalLink } from "lucide-react";
import type { GroundedSegment, SourceMaterial } from "@/lib/types";

export function GroundingPanel({
  segments,
  sources,
}: {
  segments: GroundedSegment[];
  sources: SourceMaterial[];
}) {
  const [selectedSegmentId, setSelectedSegmentId] = useState<string | null>(
    segments.find((s) => s.citation.type === "source")?.id || null
  );

  const sourceCount = segments.filter((s) => s.citation.type === "source").length;
  const povCount = segments.filter((s) => s.citation.type === "pov").length;
  const unverifiedCount = segments.filter(
    (s) => s.citation.type === "unverified"
  ).length;

  const selectedSegment = segments.find((s) => s.id === selectedSegmentId);

  const claimCountsBySource = new Map<number, number>();
  for (const seg of segments) {
    if (seg.citation.type === "source") {
      const n = seg.citation.citationNumber;
      claimCountsBySource.set(n, (claimCountsBySource.get(n) || 0) + 1);
    }
  }

  return (
    <div className="rounded-xl border border-line bg-background p-4 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
        <div>
          <h3 className="text-sm font-semibold text-foreground">
            Source Grounding Inspector
          </h3>
          <p className="mt-0.5 text-xs text-muted">
            Click any claim to verify it against your sources or topic POV.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5 text-[12px] font-semibold">
          <span className="rounded-full bg-ok/10 px-2.5 py-0.5 text-ok">
            ✓ {sourceCount} source-cited
          </span>
          <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-accent">
            {povCount} your POV
          </span>
          {unverifiedCount > 0 && (
            <span className="rounded-full bg-danger/10 px-2.5 py-0.5 text-danger">
              ! {unverifiedCount} check
            </span>
          )}
        </div>
      </div>

      <div className="mt-3 max-h-72 space-y-2 overflow-y-auto pr-1">
        {segments.length === 0 ? (
          <p className="text-xs text-muted">
            Add text to see live sentence-level source grounding.
          </p>
        ) : (
          segments.map((seg) => {
            const isSelected = seg.id === selectedSegmentId;
            const badge =
              seg.citation.type === "source"
                ? `[${seg.citation.citationNumber}] ✓ grounded`
                : seg.citation.type === "pov"
                  ? "POV · your take"
                  : "Unverified claim";

            const badgeClass =
              seg.citation.type === "source"
                ? "text-ok bg-ok/10"
                : seg.citation.type === "pov"
                  ? "text-accent bg-accent-soft"
                  : "text-danger bg-danger/10";

            return (
              <button
                key={seg.id}
                type="button"
                onClick={() => setSelectedSegmentId(seg.id)}
                className={`btn-press w-full cursor-pointer rounded-lg border p-3 text-left ${
                  isSelected
                    ? "border-accent bg-surface"
                    : "border-line bg-surface/60 hover:border-rule"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="min-w-0 text-xs leading-relaxed text-foreground">
                    {seg.text}
                  </p>
                  <span
                    className={`shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 font-mono text-[12px] font-semibold ${badgeClass}`}
                  >
                    {badge}
                  </span>
                </div>
              </button>
            );
          })
        )}
      </div>

      {selectedSegment && (
        <div className="mt-3 border-t border-line pt-3">
          <p className="field-label mb-1.5">
            {selectedSegment.citation.type === "source"
              ? `Cited passage · [${selectedSegment.citation.citationNumber}] ${selectedSegment.citation.label}`
              : selectedSegment.citation.type === "pov"
                ? "Origin · Your Topic & Point of View"
                : "Verification note"}
          </p>
          <p className="rounded-lg border border-accent/40 bg-surface px-3 py-2 text-xs leading-relaxed text-muted">
            {selectedSegment.citation.type === "source"
              ? `“${selectedSegment.citation.excerpt}”`
              : selectedSegment.citation.type === "pov"
                ? "Matches your post topic or point of view—reflects your perspective rather than external data."
                : "This sentence doesn't match an attached source excerpt or your original topic/take. Double-check any claims before approving."}
          </p>
        </div>
      )}

      <div className="mt-3 border-t border-line pt-3">
        <p className="field-label mb-2">
          Sources used while generating ({sources.length})
        </p>
        {sources.length === 0 ? (
          <p className="rounded-lg border border-dashed border-line bg-surface p-2.5 text-xs text-muted">
            No files, URLs, notes, or Google Search citations were used for this
            draft. Select sources in Step 01 or enable Google Search in Gemini
            settings.
          </p>
        ) : (
          <ul className="max-h-56 space-y-2 overflow-y-auto pr-1">
            {sources.map((src) => {
              const matchedClaims =
                claimCountsBySource.get(src.citationNumber) || 0;
              const methodLabel =
                src.extractionMethod === "gemini-search"
                  ? "Google Search"
                  : (src.extractionMethod || src.kind).toUpperCase();
              return (
                <li
                  key={src.id}
                  className="rounded-lg border border-line bg-surface p-2.5 text-xs space-y-1"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="min-w-0 font-medium text-foreground">
                      <span className="font-mono font-semibold text-accent">
                        [{src.citationNumber}]
                      </span>{" "}
                      {src.title}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="rounded-full border border-line bg-background px-2 py-0.5 font-mono text-[12px] font-semibold uppercase text-muted">
                        {methodLabel}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 font-mono text-[12px] font-medium ${
                          matchedClaims > 0
                            ? "bg-ok/10 text-ok"
                            : "bg-accent-soft text-accent"
                        }`}
                      >
                        {matchedClaims > 0
                          ? `✓ ${matchedClaims} cited claim${matchedClaims === 1 ? "" : "s"}`
                          : "✓ context used"}
                      </span>
                    </div>
                  </div>
                  {src.url && (
                    <a
                      href={src.url}
                      target="_blank"
                      rel="noreferrer"
                      title={src.url}
                      className="inline-flex max-w-full items-center gap-1 truncate font-mono text-[12px] text-link hover:underline"
                    >
                      <ExternalLink className="h-3 w-3 shrink-0" />
                      <span className="truncate">{src.url}</span>
                    </a>
                  )}
                  {(src.keyFacts?.[0] || src.content) && (
                    <p className="line-clamp-2 text-[12px] leading-relaxed text-muted">
                      {src.keyFacts?.[0] || src.content}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
