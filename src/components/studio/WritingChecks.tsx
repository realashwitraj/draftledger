"use client";

import { findAiTells } from "@/lib/ai-tells";

// Things no pattern check can catch; shown with every draft as the human pass.
const HUMAN_PASS = [
  "Add one detail only you could know: a name, a number, a moment, a mistake.",
  "Read it out loud. Rewrite any sentence you would not say to a colleague.",
  "If the first line is a warm-up, delete it and start with the second.",
  "Check every number and claim against the grounding panel before approving.",
];

export function WritingChecks({ text }: { text: string }) {
  const hits = findAiTells(text);

  return (
    <div className="rounded-xl border border-line bg-background p-4 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-foreground">
          Human voice check
        </h3>
        <span
          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
            hits.length ? "bg-danger/10 text-danger" : "bg-ok/10 text-ok"
          }`}
        >
          {hits.length
            ? `${hits.length} AI pattern${hits.length === 1 ? "" : "s"} to fix`
            : "✓ No AI patterns found"}
        </span>
      </div>

      {hits.length > 0 && (
        <ul className="mt-3 space-y-2">
          {hits.map((hit) => (
            <li
              key={hit.id}
              className="rounded-lg border border-line bg-surface/60 p-3 text-xs leading-relaxed"
            >
              <p className="font-semibold text-foreground">{hit.label}</p>
              <p className="mt-0.5 text-muted">
                Found:{" "}
                {hit.examples.map((ex, i) => (
                  <span key={ex}>
                    {i > 0 && ", "}
                    <span className="font-mono text-danger">
                      “{ex.length > 60 ? `${ex.slice(0, 60)}…` : ex}”
                    </span>
                  </span>
                ))}
              </p>
              <p className="mt-0.5 text-foreground">Fix: {hit.fix}</p>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-3 border-t border-line pt-3">
        <p className="field-label mb-1.5">Before you approve</p>
        <ul className="list-disc space-y-1 pl-4 text-xs leading-relaxed text-muted">
          {HUMAN_PASS.map((tip) => (
            <li key={tip}>{tip}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
