"use client";

import { Fragment, useEffect, useRef, type CSSProperties } from "react";
import { BarChart3, FileText, Mic, type LucideIcon } from "lucide-react";

type Part = string | { chip: string; icon: LucideIcon };

// The statement lights up word by word while its section is pinned; chips are the real inputs.
const PARTS: Part[] = [
  ..."A post written from nowhere sounds like everyone else's. DraftLedger starts from".split(" "),
  { chip: "your interview notes,", icon: FileText },
  { chip: "a voice memo", icon: Mic },
  "and",
  { chip: "the numbers you already track,", icon: BarChart3 },
  ..."and every sentence keeps a link back to where it came from.".split(" "),
];

export function Manifesto() {
  const trackRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let targetP = 0;
    let curP = 0;
    let lastT = 0;
    const readTarget = () => {
      const rect = track.getBoundingClientRect();
      const travel = rect.height - window.innerHeight;
      const lead = window.innerHeight * 0.45;
      const span = travel + lead;
      targetP = reduce.matches ? 1 : span > 0 ? Math.min(1, Math.max(0, (lead - rect.top) / span)) : 1;
    };
    const tick = (now: number) => {
      frame = 0;
      if (reduce.matches) {
        curP = targetP = 1;
        lastT = 0;
      } else {
        const dt = Math.min(0.05, (now - (lastT || now)) / 1000);
        lastT = now;
        const alpha = 1 - Math.exp(-14 * dt);
        curP += (targetP - curP) * alpha;
        if (Math.abs(targetP - curP) < 0.0002) {
          curP = targetP;
          lastT = 0;
        } else {
          frame = requestAnimationFrame(tick);
        }
      }
      track.style.setProperty("--p", curP.toFixed(4));
    };
    const schedule = () => {
      readTarget();
      if (!frame) frame = requestAnimationFrame(tick);
    };
    readTarget();
    curP = targetP;
    track.style.setProperty("--p", curP.toFixed(4));
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    reduce.addEventListener("change", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      reduce.removeEventListener("change", schedule);
    };
  }, []);

  return (
    <section ref={trackRef} className="mf-track bg-surface" aria-labelledby="manifesto-title">
      <div className="mf-stage">
        <div className="mf-orb" aria-hidden="true" />
        <div className="relative mx-auto w-full max-w-6xl px-[max(16px,env(safe-area-inset-left,0px))] sm:px-8 xl:max-w-[88rem] xl:px-16">
          <h2
            id="manifesto-title"
            className="max-w-5xl font-serif text-[clamp(1.85rem,4.4vw,3.9rem)] leading-[1.14] tracking-[-0.03em] text-foreground"
            style={{ "--n": PARTS.length } as CSSProperties}
          >
            {PARTS.map((part, i) => (
              <Fragment key={i}>
                {typeof part === "string" ? (
                  <span className="mf-w" style={{ "--i": i } as CSSProperties}>
                    {part}
                  </span>
                ) : (
                  <span className="mf-w mf-chip" style={{ "--i": i } as CSSProperties}>
                    <part.icon className="mf-chip-icon" strokeWidth={1.75} aria-hidden="true" />
                    {part.chip}
                  </span>
                )}{" "}
              </Fragment>
            ))}
          </h2>
          <div className="mf-rail mt-10" aria-hidden="true">
            <span />
          </div>
        </div>
      </div>
    </section>
  );
}
