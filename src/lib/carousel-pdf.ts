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

const PDF_REPLACEMENTS: Record<string, string> = {
  "→": "->",
  "←": "<-",
  "≥": ">=",
  "≤": "<=",
  "≈": "~",
  "−": "-",
  "‑": "-",
  "₹": "Rs ",
};

/**
 * jsPDF's built-in fonts only hold Windows-1252; one character outside it garbles the whole line.
 * shortcut: other alphabets print as "?", embed a Unicode TTF when those need PDF export.
 */
export function pdfText(value: string | undefined): string {
  return (value || "")
    .replace(/[→←≥≤≈−‑₹]/g, (ch) => PDF_REPLACEMENTS[ch])
    .replace(/[^\x20-\x7e\xa0-\xff\n€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]/gu, (ch) => {
      const plain = ch.normalize("NFKD").replace(/\p{M}/gu, "");
      if (/^[\x20-\x7e]+$/.test(plain)) return plain;
      return /\p{L}|\p{N}/u.test(ch) ? "?" : "";
    });
}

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

  // Cuts a one-line label to the space it has, using the font already set on the doc.
  const fitLine = (value: string, width: number) => {
    let line = pdfText(value);
    if (doc.getTextWidth(line) <= width) return line;
    while (line && doc.getTextWidth(`${line}…`) > width) line = line.slice(0, -1);
    return `${line.trimEnd()}…`;
  };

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
    const badgeText = pdfText(slide.metricBadge).toUpperCase().slice(0, 24);
    const badgeW = badgeText
      ? Math.min(200, Math.max(76, badgeText.length * 6.8 + 20))
      : 0;
    doc.text(fitLine(slide.kicker.toUpperCase(), 446 - badgeW), 42, 92);

    if (badgeText) {
      doc.setFillColor(accentSoft);
      doc.roundedRect(498 - badgeW, 76, badgeW, 22, 4, 4, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9.5);
      doc.setTextColor(accent);
      doc.text(badgeText, 498 - badgeW / 2, 90.5, { align: "center" });
    }

    // Headline
    doc.setFont("helvetica", "bold");
    doc.setFontSize(slide.kind === "cover" ? 28 : 24);
    doc.setTextColor(fg);
    const headlineLines = doc
      .splitTextToSize(pdfText(slide.headline), 440)
      .slice(0, 5);
    doc.text(headlineLines, 56, 134);

    const headlineH = headlineLines.length * (slide.kind === "cover" ? 34 : 30);
    const afterHeadlineY = 134 + headlineH + 14;

    // Accent bar next to headline
    doc.setFillColor(accent);
    doc.rect(42, 114, 4, headlineH, "F");

    // Measured first, so the body leaves room for it
    doc.setFontSize(10.5);
    const quoteLines = slide.proofQuote
      ? doc.splitTextToSize(pdfText(slide.proofQuote), 430).slice(0, 3)
      : [];
    const quoteH = quoteLines.length ? quoteLines.length * 14 + 28 : 0;

    // Body card
    doc.setFillColor(surface);
    doc.setDrawColor(line);
    doc.setLineWidth(1);
    // Wrap in the body font, shrinking long copy until it clears the footer
    doc.setFont("helvetica", "normal");
    let bodySize = 14.5;
    let bodyLines: string[];
    let bodyBoxH: number;
    do {
      doc.setFontSize(bodySize);
      bodyLines = doc.splitTextToSize(pdfText(slide.body), 424);
      bodyBoxH = Math.max(74, bodyLines.length * bodySize * 1.15 + 30);
      bodySize -= 0.5;
    } while (
      bodySize >= 6 &&
      afterHeadlineY + bodyBoxH + (quoteH && quoteH + 14) > 468
    );
    doc.roundedRect(42, afterHeadlineY, 456, bodyBoxH, 8, 8, "FD");

    doc.setTextColor(fg);
    doc.text(bodyLines, 58, afterHeadlineY + 26);

    // Optional proof quote card
    if (quoteH) {
      const quoteY = afterHeadlineY + bodyBoxH + 14;
      doc.setFillColor(accentSoft);
      doc.roundedRect(42, quoteY, 456, quoteH, 6, 6, "F");
      doc.setFillColor(accent);
      doc.rect(42, quoteY, 4, quoteH, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10.5);
      doc.setTextColor(muted);
      doc.text(quoteLines, 56, quoteY + 25);
    }

    // Footer
    doc.setDrawColor(line);
    doc.setLineWidth(0.75);
    doc.line(42, 478, 498, 478);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(muted);
    doc.text(fitLine(slide.citationTag || "Grounded in source", 330), 42, 502);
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
