"use client";

import { useEffect, useRef } from "react";
import { WaitlistForm } from "@/components/WaitlistForm";

// Closing band: drifting aurora, a light that follows the pointer, and the wordmark it lights up.
export function CloseBand({
  title = "Your next post is already in your files.",
  subtitle = "Open the Studio in your browser, or run your own copy from the GitHub repository.",
  formId = "overview-closing",
  studioHref,
}: {
  title?: string;
  subtitle?: string;
  formId?: string;
  studioHref?: string;
}) {
  const bandRef = useRef<HTMLElement>(null);
  const wordRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const band = bandRef.current;
    const word = wordRef.current;
    if (!band || !word || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let frame = 0;
    let tx = 0;
    let ty = 0;
    let sx = 0;
    let sy = 0;
    let hasMoved = false;
    let lastT = 0;
    const paint = (now: number) => {
      frame = 0;
      if (!hasMoved) {
        sx = tx;
        sy = ty;
        hasMoved = true;
      } else {
        const dt = Math.min(0.05, (now - (lastT || now)) / 1000);
        lastT = now;
        const alpha = 1 - Math.exp(-14 * dt);
        sx += (tx - sx) * alpha;
        sy += (ty - sy) * alpha;
        if (Math.hypot(tx - sx, ty - sy) > 0.35) {
          frame = requestAnimationFrame(paint);
        } else {
          sx = tx;
          sy = ty;
          lastT = 0;
        }
      }
      const b = band.getBoundingClientRect();
      const w = word.getBoundingClientRect();
      band.style.setProperty("--sx", `${sx - b.left}px`);
      band.style.setProperty("--sy", `${sy - b.top}px`);
      word.style.setProperty("--wx", `${sx - w.left}px`);
      word.style.setProperty("--wy", `${sy - w.top}px`);
    };
    const onMove = (e: PointerEvent) => {
      tx = e.clientX;
      ty = e.clientY;
      if (!frame) frame = requestAnimationFrame(paint);
    };
    band.addEventListener("pointermove", onMove);
    return () => {
      cancelAnimationFrame(frame);
      band.removeEventListener("pointermove", onMove);
    };
  }, []);

  return (
    <section ref={bandRef} id="signup" aria-labelledby="close-title" className="band grain relative overflow-hidden">
      <div className="band-aurora" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      <div className="band-spot" aria-hidden="true" />

      <div className="relative z-[6] mx-auto grid w-full max-w-6xl gap-10 px-[max(16px,env(safe-area-inset-left,0px))] pb-10 pt-24 sm:px-8 sm:pt-32 lg:grid-cols-[1.15fr_1fr] lg:items-start lg:gap-16 xl:max-w-[88rem] xl:px-16">
        <div>
          <h2
            id="close-title"
            className="font-serif text-3xl leading-tight tracking-tight text-[var(--band-ink)] [text-wrap:balance] sm:text-[2.75rem]"
          >
            {title}
          </h2>
          <p className="mt-5 max-w-lg text-base leading-relaxed text-[var(--band-muted)] sm:text-lg">
            {subtitle}
          </p>
        </div>
        <div className="min-w-0">
          <WaitlistForm id={formId} studioHref={studioHref} />
        </div>
      </div>

      <p ref={wordRef} className="band-word relative z-[6] select-none font-serif" aria-hidden="true">
        DraftLedger
      </p>
    </section>
  );
}
