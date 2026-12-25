"use client";

import { useEffect } from "react";
import Lenis from "lenis";

// The glide on the public pages. The Studio keeps the browser's own scrolling, because it is full of text boxes and lists.
export function SmoothScroll() {
  useEffect(() => {
    if (document.documentElement.dataset.motion !== "full") return;
    const lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 1.05, anchors: { duration: 1.4 }, autoRaf: true });
    return () => lenis.destroy();
  }, []);
  return null;
}
