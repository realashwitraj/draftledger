"use client";

import { useCallback, useEffect, type RefObject } from "react";

// The [data-pin] around `inner` that routes.css pins on this screen: phones and desktops pin different ones, some screens none.
function pinnedAround(inner: HTMLElement | null) {
  let el = inner?.closest<HTMLElement>("[data-pin]") ?? null;
  while (el && getComputedStyle(el).getPropertyValue("--pinned").trim() !== "1") {
    el = el.parentElement?.closest<HTMLElement>("[data-pin]") ?? null;
  }
  return el;
}

/** While a section is pinned, scrolling through it walks through `count` steps. Returns a jump to a step, for clicks. */
export function useScrollStep(inner: RefObject<HTMLElement | null>, count: number, onStep: (step: number) => void) {
  useEffect(() => {
    let last = -1;
    const read = () => {
      const el = pinnedAround(inner.current);
      if (!el) return;
      const r = el.getBoundingClientRect();
      const done = Math.min(1, Math.max(0, -r.top / (r.height - window.innerHeight)));
      const step = Math.min(count - 1, Math.floor(done * count));
      if (step !== last) onStep((last = step));
    };
    read();
    window.addEventListener("scroll", read, { passive: true });
    window.addEventListener("resize", read);
    return () => {
      window.removeEventListener("scroll", read);
      window.removeEventListener("resize", read);
    };
  }, [inner, count, onStep]);

  return useCallback(
    (step: number) => {
      const el = pinnedAround(inner.current);
      onStep(step);
      if (!el) return;
      // The section is pinned, so this jump is not visible; it keeps scroll and selection in step.
      const top = el.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({ top: top + ((step + 0.5) / count) * (el.offsetHeight - window.innerHeight), behavior: "instant" });
    },
    [inner, count, onStep]
  );
}
