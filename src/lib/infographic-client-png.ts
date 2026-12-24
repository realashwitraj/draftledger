"use client";

import { createElement } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { InfographicSvg } from "@/components/studio/InfographicSvg";
import type { InfographicSpec } from "./types";

/** Rasterizes the same drawing the editor shows; null if the browser cannot. */
export async function renderInfographicSpecToPngBase64(
  spec: InfographicSpec
): Promise<string | null> {
  const host = document.createElement("div");
  const root = createRoot(host);
  try {
    flushSync(() => root.render(createElement(InfographicSvg, { spec })));
    const svg = host.querySelector("svg");
    if (!svg) return null;
    // Firefox only draws an SVG image that states its own size.
    svg.setAttribute("width", "1080");
    svg.setAttribute("height", "1350");
    const xml = new XMLSerializer().serializeToString(svg);
    const url = URL.createObjectURL(
      new Blob([xml], { type: "image/svg+xml;charset=utf-8" })
    );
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
  } finally {
    root.unmount();
  }
}
