import { jsPDF } from "jspdf";
import type { CarouselSlide, CarouselTheme } from "./types";

export const CAROUSEL_THEMES: Record<
  CarouselTheme,
  {
    label: string;
    bg: string;
    surface: string;
    fg: string;
    muted: string;
    accent: string;
    accentSoft: string;
    line: string;
  }
> = {
  paper: {
    label: "Crisp Slate",
    bg: "#f6f7f9",
    surface: "#ffffff",
    fg: "#0f172a",
    muted: "#475569",
    accent: "#2563eb",
    accentSoft: "#eff6ff",
    line: "#cbd5e1",
  },
  ink: {
    label: "Midnight Navy",
    bg: "#090d16",
    surface: "#111827",
    fg: "#f1f5f9",
    muted: "#94a3b8",
    accent: "#3b82f6",
    accentSoft: "#172554",
    line: "#1e293b",
  },
  accent: {
    label: "Cobalt Executive",
    bg: "#ffffff",
    surface: "#f8fafc",
    fg: "#0f172a",
    muted: "#475569",
    accent: "#1d4ed8",
    accentSoft: "#dbeafe",
    line: "#bfdbfe",
  },
  editorial: {
    label: "Warm Ivory",
    bg: "#faf8f5",
    surface: "#ffffff",
    fg: "#18181b",
    muted: "#52525b",
    accent: "#b45309",
    accentSoft: "#fef3c7",
    line: "#e4e4e7",
  },
};

export function buildCarouselPdfDocument(
  slides: CarouselSlide[],
  theme: CarouselTheme
): jsPDF {
  const palette = CAROUSEL_THEMES[theme] || CAROUSEL_THEMES.paper;
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "pt",
    format: [540, 540],
  });

  slides.forEach((slide, idx) => {
    if (idx > 0) doc.addPage([540, 540], "portrait");

    const isCoverAccent = theme === "accent" && idx === 0;
    const bg = isCoverAccent ? palette.accent : palette.bg;
    const surface = isCoverAccent ? "#1e40af" : palette.surface;
    const fg = isCoverAccent ? "#ffffff" : palette.fg;
    const muted = isCoverAccent ? "#dbeafe" : palette.muted;
    const accent = isCoverAccent ? "#ffffff" : palette.accent;
    const accentSoft = isCoverAccent ? "#1e3a8a" : palette.accentSoft;
    const line = isCoverAccent ? "#60a5fa" : palette.line;

    doc.setFillColor(bg);
    doc.rect(0, 0, 540, 540, "F");

    // Top progress bar across deck
    const progressW = (456 * (idx + 1)) / Math.max(1, slides.length);
    doc.setFillColor(line);
    doc.rect(42, 24, 456, 3, "F");
    doc.setFillColor(accent);
    doc.rect(42, 24, progressW, 3, "F");

    // Header bar
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(muted);
    doc.text("DRAFTLEDGER · MECE BRIEF", 42, 46);
    doc.text(
      `${String(idx + 1).padStart(2, "0")} / ${String(slides.length).padStart(2, "0")}`,
      498,
      46,
      { align: "right" }
    );

    doc.setDrawColor(line);
    doc.setLineWidth(0.75);
    doc.line(42, 58, 498, 58);

    // Kicker + Metric badge
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    doc.setTextColor(accent);
    doc.text((slide.kicker || "").toUpperCase(), 42, 92);

    if (slide.metricBadge) {
      const badgeText = slide.metricBadge.toUpperCase().slice(0, 24);
      const badgeW = Math.min(200, Math.max(76, badgeText.length * 6.8 + 20));
      doc.setFillColor(accentSoft);
      doc.roundedRect(498 - badgeW, 76, badgeW, 22, 4, 4, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9.5);
      doc.setTextColor(accent);
      doc.text(badgeText, 498 - badgeW / 2, 90.5, { align: "center" });
    }

    // Accent bar next to headline
    doc.setFillColor(accent);
    doc.rect(42, 114, 4, 48, "F");

    // Headline
    doc.setFont("helvetica", "bold");
    doc.setFontSize(slide.kind === "cover" ? 28 : 24);
    doc.setTextColor(fg);
    const headlineLines = doc.splitTextToSize(slide.headline || "", 440);
    doc.text(headlineLines, 56, 134);

    const afterHeadlineY = 134 + headlineLines.length * (slide.kind === "cover" ? 34 : 30) + 14;

    // Body card
    doc.setFillColor(surface);
    doc.setDrawColor(line);
    doc.setLineWidth(1);
    const bodyLines = doc.splitTextToSize(slide.body || "", 424);
    const bodyBoxH = Math.max(74, bodyLines.length * 21 + 28);
    doc.roundedRect(42, afterHeadlineY, 456, bodyBoxH, 8, 8, "FD");

    doc.setFont("helvetica", "normal");
    doc.setFontSize(14.5);
    doc.setTextColor(fg);
    doc.text(bodyLines, 58, afterHeadlineY + 26);

    // Optional proof quote card
    if (slide.proofQuote && afterHeadlineY + bodyBoxH + 62 < 466) {
      const quoteY = afterHeadlineY + bodyBoxH + 14;
      doc.setFillColor(accentSoft);
      doc.roundedRect(42, quoteY, 456, 42, 6, 6, "F");
      doc.setFillColor(accent);
      doc.rect(42, quoteY, 4, 42, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10.5);
      doc.setTextColor(muted);
      doc.text(slide.proofQuote.slice(0, 74), 56, quoteY + 25);
    }

    // Footer
    doc.setDrawColor(line);
    doc.setLineWidth(0.75);
    doc.line(42, 478, 498, 478);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(muted);
    doc.text(slide.citationTag || "Grounded in source", 42, 502);
    doc.text("Ashwit Raj · Swipe ->", 498, 502, { align: "right" });
  });

  return doc;
}

export function buildCarouselPdfBytes(
  slides: CarouselSlide[],
  theme: CarouselTheme
): Uint8Array {
  const doc = buildCarouselPdfDocument(slides, theme);
  return new Uint8Array(doc.output("arraybuffer"));
}
