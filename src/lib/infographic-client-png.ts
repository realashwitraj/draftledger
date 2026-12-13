"use client";

import type { InfographicSpec } from "./types";

function escXml(str: string): string {
  return (str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function wrapText(text: string, maxChars: number): string[] {
  const words = (text || "").trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    if ((line + " " + w).trim().length <= maxChars) {
      line = (line + " " + w).trim();
    } else {
      if (line) lines.push(line);
      line = w;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export async function renderInfographicSpecToPngBase64(
  spec: InfographicSpec
): Promise<string | null> {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return null;
  }

  try {
    const titleLines = wrapText(spec.title, 34).slice(0, 3);
    const subtitleLines = wrapText(spec.subtitle, 56).slice(0, 2);
    const takeawayLines = wrapText(spec.takeaway, 54).slice(0, 3);
    const items = (spec.items || []).slice(0, 3);

    const headerBottom =
      200 + titleLines.length * 56 + subtitleLines.length * 34;
    const cardStartY = headerBottom + 24;
    const availH = Math.max(460, 1080 - cardStartY);
    const cardGap = 20;
    const cardH = Math.floor(
      (availH - cardGap * Math.max(0, items.length - 1)) /
        Math.max(1, items.length)
    );

    const cardsXml = items
      .map((item, idx) => {
        const y = cardStartY + idx * (cardH + cardGap);
        const headLines = wrapText(item.heading, 42).slice(0, 2);
        const detailLines = wrapText(item.detail, 58).slice(0, 2);
        const headY = item.metric ? y + 104 : y + 76;
        const detailY = headY + headLines.length * 32 + 8;

        return `
          <rect x="64" y="${y}" width="952" height="${cardH}" rx="16" fill="#ffffff" stroke="#cbd5e1" stroke-width="2" />
          <rect x="64" y="${y}" width="10" height="${cardH}" rx="4" fill="#2563eb" />
          <text x="96" y="${y + 38}" font-family="sans-serif" font-size="18" font-weight="700" fill="#2563eb">${escXml((item.label || `0${idx + 1}`).toUpperCase())}</text>
          ${item.citationTag ? `<text x="990" y="${y + 38}" text-anchor="end" font-family="monospace" font-size="16" fill="#64748b">${escXml(item.citationTag)}</text>` : ""}
          ${item.metric ? `<text x="96" y="${y + 70}" font-family="sans-serif" font-size="22" font-weight="700" fill="#1d4ed8">${escXml(item.metric)}</text>` : ""}
          ${headLines
            .map(
              (l, i) =>
                `<text x="96" y="${headY + i * 32}" font-family="sans-serif" font-size="26" font-weight="700" fill="#0f172a">${escXml(l)}</text>`
            )
            .join("")}
          ${detailLines
            .map(
              (l, i) =>
                `<text x="96" y="${detailY + i * 26}" font-family="sans-serif" font-size="20" fill="#334155">${escXml(l)}</text>`
            )
            .join("")}
        `;
      })
      .join("");

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
      <rect width="1080" height="1350" fill="#f6f7f9" />
      <rect width="1080" height="14" fill="#2563eb" />
      <text x="64" y="84" font-family="sans-serif" font-size="20" font-weight="700" letter-spacing="2" fill="#2563eb">${escXml((spec.kicker || "DRAFTLEDGER BRIEF").toUpperCase())}</text>
      ${titleLines
        .map(
          (l, i) =>
            `<text x="64" y="${142 + i * 56}" font-family="serif" font-size="48" font-weight="700" fill="#0f172a">${escXml(l)}</text>`
        )
        .join("")}
      ${subtitleLines
        .map(
          (l, i) =>
            `<text x="64" y="${158 + titleLines.length * 56 + i * 34}" font-family="sans-serif" font-size="24" fill="#475569">${escXml(l)}</text>`
        )
        .join("")}
      ${cardsXml}
      <rect x="64" y="1116" width="952" height="164" rx="16" fill="#0f172a" />
      <text x="96" y="1156" font-family="sans-serif" font-size="16" font-weight="700" letter-spacing="1.8" fill="#93c5fd">EXECUTIVE TAKEAWAY</text>
      ${takeawayLines
        .map(
          (l, i) =>
            `<text x="96" y="${1194 + i * 28}" font-family="sans-serif" font-size="22" fill="#f8fafc">${escXml(l)}</text>`
        )
        .join("")}
      <text x="64" y="1318" font-family="sans-serif" font-size="16" fill="#64748b">${escXml(spec.footerLabel || "DraftLedger · Open Source (MIT)")}</text>
    </svg>`;

    const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    try {
      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("Failed to rasterize SVG"));
        img.src = url;
      });
      const canvas = document.createElement("canvas");
      canvas.width = 1080;
      canvas.height = 1350;
      const ctx = canvas.getContext("2d");
      if (!ctx) return null;
      ctx.drawImage(img, 0, 0, 1080, 1350);
      return canvas.toDataURL("image/png");
    } finally {
      URL.revokeObjectURL(url);
    }
  } catch {
    return null;
  }
}
