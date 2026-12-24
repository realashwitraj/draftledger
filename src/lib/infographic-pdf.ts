import { jsPDF } from "jspdf";
import { pdfText } from "./carousel-pdf";
import type { InfographicSpec } from "./types";

function cleanPdfText(value: string | undefined, fallback = ""): string {
  return pdfText(value || fallback).replace(/\s+/g, " ").trim();
}

export function buildInfographicPdfBytes(spec: InfographicSpec): Uint8Array {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "pt",
    format: [540, 675],
  });

  // Clean Slate & Cobalt backdrop
  doc.setFillColor("#f6f7f9");
  doc.rect(0, 0, 540, 675, "F");

  // Top cobalt bar
  doc.setFillColor("#2563eb");
  doc.rect(0, 0, 540, 8, "F");

  // Header
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor("#2563eb");
  doc.text(cleanPdfText(spec.kicker, "DRAFTLEDGER BRIEF").toUpperCase(), 36, 38);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.setTextColor("#0f172a");
  const titleLines = doc.splitTextToSize(
    cleanPdfText(spec.title, "Operational Breakdown"),
    468
  ) as string[];
  doc.text(titleLines.slice(0, 3), 36, 68);

  let cursorY = 68 + Math.min(3, titleLines.length) * 26 + 4;
  if (spec.subtitle) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.setTextColor("#475569");
    const subLines = doc.splitTextToSize(
      cleanPdfText(spec.subtitle),
      468
    ) as string[];
    doc.text(subLines.slice(0, 2), 36, cursorY);
    cursorY += Math.min(2, subLines.length) * 16 + 14;
  } else {
    cursorY += 12;
  }

  // MECE Cards (up to 3)
  const items = (spec.items || []).slice(0, 3);
  const availH = Math.max(250, 535 - cursorY);
  const cardGap = 12;
  const cardH = Math.floor((availH - cardGap * Math.max(0, items.length - 1)) / Math.max(1, items.length));

  items.forEach((item, idx) => {
    const y = cursorY + idx * (cardH + cardGap);
    doc.setFillColor("#ffffff");
    doc.setDrawColor("#cbd5e1");
    doc.setLineWidth(0.9);
    doc.roundedRect(36, y, 468, cardH, 8, 8, "FD");

    // Left accent stripe
    doc.setFillColor("#2563eb");
    doc.rect(36, y, 5, cardH, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor("#2563eb");
    doc.text(cleanPdfText(item.label, `0${idx + 1}`).toUpperCase(), 52, y + 18);

    if (item.citationTag) {
      doc.setTextColor("#64748b");
      doc.text(cleanPdfText(item.citationTag), 492, y + 18, { align: "right" });
    }

    if (item.metric) {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor("#1d4ed8");
      doc.text(cleanPdfText(item.metric), 52, y + 34);
    }

    doc.setFont("helvetica", "bold");
    doc.setFontSize(12.5);
    doc.setTextColor("#0f172a");
    const headY = item.metric ? y + 51 : y + 36;
    const headLines = doc.splitTextToSize(
      cleanPdfText(item.heading),
      430
    ) as string[];
    doc.text(headLines.slice(0, 2), 52, headY);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.8);
    doc.setTextColor("#334155");
    const detailY = headY + Math.min(2, headLines.length) * 14 + 2;
    const detailLines = doc.splitTextToSize(
      cleanPdfText(item.detail),
      430
    ) as string[];
    doc.text(detailLines.slice(0, 2), 52, detailY);
  });

  // Takeaway footer box
  doc.setFillColor("#0f172a");
  doc.roundedRect(36, 554, 468, 82, 8, 8, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor("#93c5fd");
  doc.text("EXECUTIVE TAKEAWAY", 50, 574);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10.5);
  doc.setTextColor("#f8fafc");
  const takeawayLines = doc.splitTextToSize(
    cleanPdfText(spec.takeaway),
    440
  ) as string[];
  doc.text(takeawayLines.slice(0, 3), 50, 592);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor("#64748b");
  doc.text(
    cleanPdfText(spec.footerLabel, "DraftLedger · Open Source (MIT)"),
    36,
    656
  );

  return new Uint8Array(doc.output("arraybuffer"));
}
