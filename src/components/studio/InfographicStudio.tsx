"use client";

import { useRef, useState } from "react";
import { Download } from "lucide-react";
import type { InfographicSpec } from "@/lib/types";
import { renderInfographicSpecToPngBase64 } from "@/lib/infographic-client-png";
import { InfographicSvg, normalizeLayout } from "./InfographicSvg";

export function InfographicStudio({
  spec,
  onChange,
}: {
  spec: InfographicSpec;
  onChange: (next: InfographicSpec) => void;
}) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [exportError, setExportError] = useState(false);

  const activeLayout = normalizeLayout(spec.layout);
  const items = spec.items.slice(0, 3);

  function downloadSvg() {
    if (!svgRef.current) return;
    const xml = new XMLSerializer().serializeToString(svgRef.current);
    const blob = new Blob([xml], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "draftledger-infographic.svg";
    a.click();
    URL.revokeObjectURL(url);
  }

  async function downloadPng() {
    setDownloading(true);
    setExportError(false);
    const pngUrl = await renderInfographicSpecToPngBase64(spec);
    setDownloading(false);
    if (!pngUrl) {
      setExportError(true);
      return;
    }
    const a = document.createElement("a");
    a.href = pngUrl;
    a.download = "draftledger-infographic.png";
    a.click();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: "mece-tree", label: "MECE Pillars" },
              { id: "matrix", label: "Old vs. Grounded Matrix" },
              { id: "scqa", label: "SCQA Flow" },
            ] as const
          ).map((l) => (
            <button
              key={l.id}
              type="button"
              onClick={() => onChange({ ...spec, layout: l.id })}
              className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                activeLayout === l.id
                  ? "border-foreground bg-foreground text-background"
                  : "border-line bg-background text-muted hover:text-foreground"
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={downloadSvg}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-line bg-background px-3 py-1.5 text-xs font-medium hover:border-foreground/30"
          >
            <Download className="h-3.5 w-3.5" /> SVG
          </button>
          <button
            type="button"
            onClick={downloadPng}
            disabled={downloading}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-accent px-3.5 py-1.5 text-xs font-semibold text-accent-ink shadow-sm"
          >
            <Download className="h-3.5 w-3.5" />
            {downloading ? "Rendering…" : "Download PNG (1080×1350)"}
          </button>
        </div>
      </div>

      {exportError && (
        <p role="alert" className="text-xs text-danger">
          Your browser could not render the PNG. Download the SVG instead.
        </p>
      )}

      <div className="grid grid-cols-1 gap-5 md:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)]">
        {/* Design-Intensive MECE SVG Canvas */}
        <div className="self-start overflow-hidden rounded-xl border border-line shadow-md">
          <InfographicSvg ref={svgRef} spec={spec} />
        </div>

        {/* MECE Infographic Editor */}
        <div className="space-y-3 rounded-xl border border-line bg-background p-4">
          <p className="field-label border-b border-line pb-2.5">
            Edit MECE infographic
          </p>
          <div>
            <label className="field-label mb-1">Governing thesis</label>
            <input
              type="text"
              value={spec.title}
              onChange={(e) => onChange({ ...spec, title: e.target.value })}
              className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm outline-none focus:border-accent"
            />
          </div>
          <div>
            <label className="field-label mb-1">Subtitle</label>
            <input
              type="text"
              value={spec.subtitle}
              onChange={(e) => onChange({ ...spec, subtitle: e.target.value })}
              className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm outline-none focus:border-accent"
            />
          </div>
          {items.map((item, idx) => (
            <div
              key={idx}
              className="space-y-1.5 rounded-lg border border-line bg-surface p-3"
            >
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-[90px_minmax(0,1fr)]">
                <input
                  type="text"
                  value={item.metric || ""}
                  onChange={(e) => {
                    const nextItems = spec.items.map((it, i) =>
                      i === idx ? { ...it, metric: e.target.value } : it
                    );
                    onChange({ ...spec, items: nextItems });
                  }}
                  placeholder="Metric"
                  className="rounded-md border border-line bg-background px-2 py-1 font-mono text-xs font-semibold outline-none focus:border-accent"
                />
                <input
                  type="text"
                  value={item.heading}
                  onChange={(e) => {
                    const nextItems = spec.items.map((it, i) =>
                      i === idx ? { ...it, heading: e.target.value } : it
                    );
                    onChange({ ...spec, items: nextItems });
                  }}
                  className="rounded-md border border-line bg-background px-2.5 py-1 text-xs font-semibold outline-none focus:border-accent"
                />
              </div>
              <textarea
                rows={2}
                value={item.detail}
                onChange={(e) => {
                  const nextItems = spec.items.map((it, i) =>
                    i === idx ? { ...it, detail: e.target.value } : it
                  );
                  onChange({ ...spec, items: nextItems });
                }}
                className="w-full rounded-md border border-line bg-background px-2.5 py-1.5 text-xs outline-none focus:border-accent"
              />
              <input
                type="text"
                value={item.contrastOld || ""}
                onChange={(e) => {
                  const nextItems = spec.items.map((it, i) =>
                    i === idx ? { ...it, contrastOld: e.target.value } : it
                  );
                  onChange({ ...spec, items: nextItems });
                }}
                placeholder="Contrast: what weak teams do instead..."
                className="w-full rounded-md border border-line bg-background px-2.5 py-1 text-[12px] outline-none focus:border-accent"
              />
            </div>
          ))}
          <div>
            <label className="field-label mb-1">Governing takeaway</label>
            <textarea
              rows={2}
              value={spec.takeaway}
              onChange={(e) => onChange({ ...spec, takeaway: e.target.value })}
              className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm outline-none focus:border-accent"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
