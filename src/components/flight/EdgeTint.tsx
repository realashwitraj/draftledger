"use client";

import { useEffect } from "react";
import { gradientAt } from "@/lib/gradient";

// The page's own colour at a height of the screen: the first full-width thing there that has one. Cards and Tally do not count.
function colourAt(y: number) {
  const width = document.documentElement.clientWidth;
  for (const el of document.elementsFromPoint(width / 2, y)) {
    if (el.clientWidth < width - 2) continue;
    const { backgroundColor, backgroundImage } = getComputedStyle(el);
    if (backgroundImage.startsWith("linear-gradient")) {
      const r = el.getBoundingClientRect();
      const colour = gradientAt(backgroundImage, (y - r.top) / r.height);
      if (colour) return colour;
    }
    if (backgroundColor !== "transparent" && !backgroundColor.endsWith(", 0)")) return backgroundColor;
  }
  return getComputedStyle(document.body).backgroundColor;
}

/**
 * iPhone Safari paints a solid bar behind the clock and the address bar as soon as anything pinned touches that edge of the screen,
 * and keeps the last colour it saw for the rest of the visit. So once a page with pinned scenes is scrolled, a thin strip of our own
 * at each edge decides the colour. Safari only looks again when the strip is a new element, so every new colour gets one.
 */
export function EdgeTint() {
  useEffect(() => {
    if (!CSS.supports("-webkit-touch-callout", "none")) return;
    let strips: HTMLElement[] = [];
    let frame = 0;

    const update = () => {
      frame = 0;
      if (!strips.length) {
        if (window.scrollY < 5 || !document.querySelector(".flight, .rt")) return;
        strips = ["top", "bottom"].map((edge) => {
          const strip = document.createElement("div");
          strip.className = `edge-tint edge-tint-${edge}`;
          document.body.append(strip);
          return strip;
        });
      }
      strips = strips.map((strip, i) => {
        const r = strip.getBoundingClientRect();
        const colour = colourAt(i === 0 ? r.bottom + 1 : r.top - 1);
        if (strip.style.backgroundColor === colour) return strip;
        const fresh = strip.cloneNode() as HTMLElement;
        fresh.style.backgroundColor = colour;
        strip.replaceWith(fresh);
        return fresh;
      });
    };
    const ask = () => {
      frame ||= requestAnimationFrame(update);
    };

    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    document.addEventListener("transitionend", ask); // a new client on the agencies page changes the colour without scrolling
    const theme = new MutationObserver(ask);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", ask);
      window.removeEventListener("resize", ask);
      document.removeEventListener("transitionend", ask);
      theme.disconnect();
      strips.forEach((s) => s.remove());
    };
  }, []);

  return null;
}
