"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Download, Plus, Trash2 } from "lucide-react";
import { buildCarouselPdfDocument, CAROUSEL_THEMES } from "@/lib/carousel-pdf";
import type { CarouselSlide, CarouselTheme } from "@/lib/types";

export function CarouselStudio({
  slides,
  theme,
  onChangeSlides,
  onChangeTheme,
}: {
  slides: CarouselSlide[];
  theme: CarouselTheme;
  onChangeSlides: (slides: CarouselSlide[]) => void;
  onChangeTheme: (theme: CarouselTheme) => void;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [exporting, setExporting] = useState(false);

  const safeIndex = Math.min(activeIndex, Math.max(0, slides.length - 1));
  const current = slides[safeIndex];
  const palette = CAROUSEL_THEMES[theme] || CAROUSEL_THEMES.paper;

  function updateSlide(patch: Partial<CarouselSlide>) {
    const next = slides.map((s, idx) =>
      idx === safeIndex ? { ...s, ...patch } : s
    );
    onChangeSlides(next);
  }

  function addSlide() {
    const next: CarouselSlide = {
      index: slides.length,
      kind: "evidence",
      kicker: `0${slides.length} / PILLAR`,
      headline: "New MECE pillar",
      body: "Add a humane, non-overlapping insight backed by your attached source material.",
      metricBadge: `PILLAR 0${slides.length}`,
      citationTag: "[POV] Your take",
    };
    const updated = [...slides, next].map((s, i) => ({ ...s, index: i }));
    onChangeSlides(updated);
    setActiveIndex(updated.length - 1);
  }

  function removeSlide() {
    if (slides.length <= 2) return;
    const updated = slides
      .filter((_, i) => i !== safeIndex)
      .map((s, i) => ({ ...s, index: i }));
    onChangeSlides(updated);
    setActiveIndex(Math.max(0, safeIndex - 1));
  }

  function exportCarouselPdf() {
    setExporting(true);
    try {
      const doc = buildCarouselPdfDocument(slides, theme);
      doc.save("draftledger-linkedin-carousel.pdf");
    } finally {
      setExporting(false);
    }
  }

  const isCoverAccent = theme === "accent" && safeIndex === 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(Object.keys(CAROUSEL_THEMES) as CarouselTheme[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => onChangeTheme(t)}
              className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                theme === t
                  ? "border-foreground bg-foreground text-background"
                  : "border-line bg-background text-muted hover:text-foreground"
              }`}
            >
              {CAROUSEL_THEMES[t].label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={exportCarouselPdf}
          disabled={exporting || slides.length === 0}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-accent px-3.5 py-1.5 text-xs font-semibold text-accent-ink shadow-sm transition-opacity hover:opacity-95 disabled:opacity-60"
        >
          <Download className="h-3.5 w-3.5" />
          {exporting ? "Building PDF…" : "Export LinkedIn Carousel PDF"}
        </button>
      </div>

      {current && (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          {/* Editorial MECE Slide Preview; its text grows with the slide, in the proportions of the exported PDF */}
          <div className="@container space-y-3">
            <div
              className="relative flex aspect-square w-full flex-col justify-between rounded-xl border p-6 shadow-md transition-colors"
              style={{
                backgroundColor: isCoverAccent ? palette.accent : palette.bg,
                borderColor: isCoverAccent ? "#60a5fa" : palette.line,
                color: isCoverAccent ? "#ffffff" : palette.fg,
              }}
            >
              {/* Top progress bar + header */}
              <div>
                <div
                  className="mb-3 h-1 w-full overflow-hidden rounded-full"
                  style={{
                    backgroundColor: isCoverAccent
                      ? "rgba(255,255,255,0.22)"
                      : palette.line,
                  }}
                >
                  <div
                    className="h-full rounded-full transition-[width] duration-200"
                    style={{
                      width: `${((safeIndex + 1) / Math.max(1, slides.length)) * 100}%`,
                      backgroundColor: isCoverAccent
                        ? "#ffffff"
                        : palette.accent,
                    }}
                  />
                </div>
                <div
                  className="flex items-center justify-between border-b pb-2 font-mono text-[12px] font-semibold tracking-widest"
                  style={{
                    borderColor: isCoverAccent
                      ? "rgba(255,255,255,0.25)"
                      : palette.line,
                    color: isCoverAccent ? "#dbeafe" : palette.muted,
                  }}
                >
                  <span>DRAFTLEDGER · MECE BRIEF</span>
                  <span className="shrink-0 whitespace-nowrap">
                    {String(safeIndex + 1).padStart(2, "0")} /{" "}
                    {String(slides.length).padStart(2, "0")}
                  </span>
                </div>
              </div>

              {/* Center structured content */}
              <div className="my-auto space-y-3 py-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p
                    className="font-mono text-[12px] font-semibold uppercase tracking-[0.08em]"
                    style={{
                      color: isCoverAccent ? "#dbeafe" : palette.accent,
                    }}
                  >
                    {current.kicker}
                  </p>
                  {current.metricBadge && (
                    <span
                      className="rounded-md px-2 py-0.5 font-mono text-[12px] font-bold uppercase"
                      style={{
                        backgroundColor: isCoverAccent
                          ? "rgba(255,255,255,0.18)"
                          : palette.accentSoft,
                        color: isCoverAccent ? "#ffffff" : palette.accent,
                      }}
                    >
                      {current.metricBadge}
                    </span>
                  )}
                </div>

                <div
                  className="border-l-4 pl-3"
                  style={{
                    borderColor: isCoverAccent ? "#ffffff" : palette.accent,
                  }}
                >
                  <h4
                    className={`font-serif leading-[1.12] tracking-tight ${
                      current.kind === "cover"
                        ? "text-2xl sm:text-[max(26px,5.2cqw)]"
                        : "text-xl sm:text-[max(22px,4.5cqw)]"
                    }`}
                  >
                    {current.headline}
                  </h4>
                </div>

                <div
                  className="rounded-lg border p-3.5"
                  style={{
                    backgroundColor: isCoverAccent
                      ? "rgba(15, 23, 42, 0.25)"
                      : palette.surface,
                    borderColor: isCoverAccent
                      ? "rgba(255,255,255,0.2)"
                      : palette.line,
                  }}
                >
                  <p
                    className="text-xs leading-relaxed sm:text-[max(13px,2.7cqw)]"
                    style={{
                      color: isCoverAccent ? "#f8fafc" : palette.fg,
                    }}
                  >
                    {current.body}
                  </p>
                </div>

                {current.proofQuote && (
                  <div
                    className="rounded-md border-l-2 px-3 py-2 text-[12px] font-medium"
                    style={{
                      backgroundColor: isCoverAccent
                        ? "rgba(255,255,255,0.12)"
                        : palette.accentSoft,
                      borderColor: isCoverAccent ? "#ffffff" : palette.accent,
                      color: isCoverAccent ? "#e0f2fe" : palette.muted,
                    }}
                  >
                    {current.proofQuote}
                  </div>
                )}
              </div>

              {/* Footer */}
              <div
                className="flex items-center justify-between border-t pt-2.5 font-mono text-[12px] font-semibold"
                style={{
                  borderColor: isCoverAccent
                    ? "rgba(255,255,255,0.25)"
                    : palette.line,
                  color: isCoverAccent ? "#dbeafe" : palette.muted,
                }}
              >
                <span className="truncate">{current.citationTag}</span>
                <span className="shrink-0">Swipe →</span>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setActiveIndex(Math.max(0, safeIndex - 1))}
                disabled={safeIndex === 0}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-line bg-background px-3 py-1.5 text-xs font-medium disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" /> Prev
              </button>

              <div className="flex items-center gap-1.5">
                {slides.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    aria-label={`Slide ${idx + 1}`}
                    className="group flex cursor-pointer items-center"
                  >
                    {/* The button is taller on touch screens; the dot stays a dot */}
                    <span
                      className={`h-2 rounded-full transition-[width,background-color] duration-200 ${
                        idx === safeIndex
                          ? "w-6 bg-accent"
                          : "w-2 bg-foreground/20 group-hover:bg-foreground/40"
                      }`}
                    />
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() =>
                  setActiveIndex(Math.min(slides.length - 1, safeIndex + 1))
                }
                disabled={safeIndex === slides.length - 1}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-line bg-background px-3 py-1.5 text-xs font-medium disabled:opacity-40"
              >
                Next <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Slide Editor */}
          <div className="space-y-3 rounded-xl border border-line bg-background p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2.5">
              <p className="field-label">Edit slide {safeIndex + 1}</p>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={addSlide}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-line bg-surface px-2.5 py-1 text-[12px] font-medium hover:border-foreground/30"
                >
                  <Plus className="h-3 w-3" /> Add
                </button>
                <button
                  type="button"
                  onClick={removeSlide}
                  disabled={slides.length <= 2}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-line bg-surface px-2.5 py-1 text-[12px] font-medium text-danger hover:border-danger disabled:opacity-40"
                >
                  <Trash2 className="h-3 w-3" /> Remove
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div>
                <label className="field-label mb-1">Kicker</label>
                <input
                  type="text"
                  value={current.kicker}
                  onChange={(e) => updateSlide({ kicker: e.target.value })}
                  className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-xs outline-none focus:border-accent"
                />
              </div>
              <div>
                <label className="field-label mb-1">Metric / Badge</label>
                <input
                  type="text"
                  value={current.metricBadge || ""}
                  onChange={(e) => updateSlide({ metricBadge: e.target.value })}
                  placeholder="e.g. 11 / 14 BUYERS"
                  className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-xs outline-none focus:border-accent"
                />
              </div>
            </div>

            <div>
              <label className="field-label mb-1">Headline</label>
              <textarea
                rows={2}
                value={current.headline}
                onChange={(e) => updateSlide({ headline: e.target.value })}
                className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm outline-none focus:border-accent"
              />
            </div>

            <div>
              <label className="field-label mb-1">Body copy</label>
              <textarea
                rows={4}
                value={current.body}
                onChange={(e) => updateSlide({ body: e.target.value })}
                className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm outline-none focus:border-accent"
              />
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div>
                <label className="field-label mb-1">Proof callout (optional)</label>
                <input
                  type="text"
                  value={current.proofQuote || ""}
                  onChange={(e) => updateSlide({ proofQuote: e.target.value })}
                  placeholder="Direct source note"
                  className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-xs outline-none focus:border-accent"
                />
              </div>
              <div>
                <label className="field-label mb-1">Source citation tag</label>
                <input
                  type="text"
                  value={current.citationTag || ""}
                  onChange={(e) => updateSlide({ citationTag: e.target.value })}
                  className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-xs outline-none focus:border-accent"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
