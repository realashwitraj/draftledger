"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { FileText, ImageIcon, Mic, PenLine, type LucideIcon } from "lucide-react";

type Tone = "ok" | "accent" | "danger";

const SOURCES: Array<{ id: string; icon: LucideIcon; name: string; meta: string; quote: string }> = [
  { id: "pdf", icon: FileText, name: "Q4_buyer_interviews.pdf", meta: "page 7", quote: "11 of 14 said the slip started in the first week." },
  { id: "png", icon: ImageIcon, name: "churn_dashboard.png", meta: "Q3 panel", quote: "Churn 2.1× for accounts with no kickoff call." },
  { id: "m4a", icon: Mic, name: "founder_memo.m4a", meta: "at 1:12", quote: "Week one is where we stop guessing." },
  { id: "you", icon: PenLine, name: "Your point of view", meta: "typed in step 2", quote: "Write the decisions down before anyone starts." },
];

const LINES: Array<{ text: string; src: string | null; tone: Tone; label: string }> = [
  { text: "Eleven of the fourteen buyers we interviewed said the project slipped in week one.", src: "pdf", tone: "ok", label: "[1]" },
  { text: "Accounts that skipped the kickoff call churned at twice the rate.", src: "png", tone: "ok", label: "[2]" },
  { text: "Our founder calls week one the week we stop guessing.", src: "m4a", tone: "ok", label: "[3]" },
  { text: "The fix is boring: one written decision log before kickoff.", src: "you", tone: "accent", label: "your view" },
  { text: "Most agencies lose a third of their margin this way.", src: null, tone: "danger", label: "no source" },
];

const TONE_PILL: Record<Tone, string> = {
  ok: "bg-ok/15 text-ok",
  accent: "bg-accent-soft text-accent",
  danger: "bg-danger/10 text-danger",
};

type Path = { d: string; tone: Tone; line: number; sx: number; sy: number };

export function GroundingGraph() {
  const [active, setActive] = useState(0);
  const [held, setHeld] = useState(false);
  const [paths, setPaths] = useState<Path[]>([]);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [motion, setMotion] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const srcRefs = useRef<Record<string, HTMLElement | null>>({});
  const lineRefs = useRef<Array<HTMLElement | null>>([]);

  // Curves are measured from the real card edges, so they stay attached at any width.
  const measure = useCallback(() => {
    const box = boxRef.current;
    if (!box) return;
    const o = box.getBoundingClientRect();
    setSize({ w: o.width, h: o.height });
    const next: Path[] = [];
    LINES.forEach((line, i) => {
      const el = lineRefs.current[i];
      if (!el) return;
      const t = el.getBoundingClientRect();
      const x2 = t.left - o.left;
      const y2 = t.top - o.top + t.height / 2;
      const srcEl = line.src ? srcRefs.current[line.src] : null;
      if (srcEl) {
        const s = srcEl.getBoundingClientRect();
        const x1 = s.right - o.left;
        const y1 = s.top - o.top + s.height / 2;
        const dx = (x2 - x1) * 0.5;
        next.push({ d: `M${x1} ${y1} C${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`, tone: line.tone, line: i, sx: x1, sy: y1 });
      } else {
        next.push({ d: `M${x2 - 90} ${y2 + 26} C${x2 - 50} ${y2 + 26}, ${x2 - 40} ${y2}, ${x2} ${y2}`, tone: line.tone, line: i, sx: x2 - 90, sy: y2 + 26 });
      }
    });
    setPaths(next);
  }, []);

  useLayoutEffect(() => {
    measure();
    const ro = new ResizeObserver(measure);
    if (boxRef.current) ro.observe(boxRef.current);
    document.fonts?.ready.then(measure);
    return () => ro.disconnect();
  }, [measure]);

  // Cycles through the sentences on its own until someone points at one.
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setMotion(!reduce);
    if (reduce || held) return;
    const box = boxRef.current;
    let inView = false;
    const io = new IntersectionObserver(([e]) => (inView = e.isIntersecting));
    if (box) io.observe(box);
    const id = window.setInterval(() => {
      if (inView && !document.hidden) setActive((a) => (a + 1) % LINES.length);
    }, 3200);
    return () => {
      window.clearInterval(id);
      io.disconnect();
    };
  }, [held]);

  const activeSrc = LINES[active].src;
  const sourced = LINES.filter((l) => l.tone === "ok").length;

  return (
    <section id="grounding" aria-labelledby="grounding-title" className="relative border-t border-line bg-surface py-24 sm:py-32">
      <div className="mx-auto w-full max-w-6xl px-[max(16px,env(safe-area-inset-left,0px))] sm:px-8 xl:max-w-[88rem] xl:px-16">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-end">
          <h2
            id="grounding-title"
            className="max-w-2xl font-serif text-3xl leading-tight tracking-tight text-foreground [text-wrap:balance] sm:text-[2.75rem]"
          >
            The grounding panel ties each sentence to its source
          </h2>
          <p className="max-w-lg text-base leading-relaxed text-muted sm:text-lg">
            Point at a sentence to see the passage behind it. Your opinions are
            marked as yours, and a claim with nothing behind it is flagged
            before you can approve the post.
          </p>
        </div>

        <div className="gg-frame mt-12 overflow-hidden rounded-3xl border border-line bg-background shadow-[var(--card-shadow)]">
          <div className="flex items-center gap-3 border-b border-line px-5 py-3">
            <span className="flex gap-1.5" aria-hidden="true">
              <span className="h-2.5 w-2.5 rounded-full bg-rule" />
              <span className="h-2.5 w-2.5 rounded-full bg-rule" />
              <span className="h-2.5 w-2.5 rounded-full bg-rule" />
            </span>
            <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">
              Grounding · Why client projects slip
            </span>
            <span className="hidden items-center gap-2 font-mono text-xs text-muted sm:flex">
              <span className="h-1.5 w-16 overflow-hidden rounded-full bg-line">
                <span className="block h-full rounded-full bg-ok" style={{ width: `${(sourced / LINES.length) * 100}%` }} />
              </span>
              {sourced} of {LINES.length} sourced
            </span>
          </div>

          <div
            ref={boxRef}
            className="gg-grid relative grid gap-8 p-5 sm:p-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(6rem,0.45fr)_minmax(0,1.25fr)] lg:gap-0"
          >
            <svg
              className="pointer-events-none absolute inset-0 hidden lg:block"
              width={size.w}
              height={size.h}
              aria-hidden="true"
            >
              {paths.map((p) => {
                const on = p.line === active;
                return (
                  <g key={p.line} className="gg-link" data-on={on} data-tone={p.tone}>
                    <path d={p.d} className="gg-path" />
                    {motion && p.tone !== "danger" && (
                      <circle r={on ? 4 : 2.5} className="gg-pulse">
                        <animateMotion dur={on ? "1.6s" : "2.8s"} repeatCount="indefinite" path={p.d} begin={`${p.line * 0.35}s`} />
                      </circle>
                    )}
                    {p.tone === "danger" && (
                      <text x={p.sx - 6} y={p.sy + 5} className="gg-q" textAnchor="end">
                        ?
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>

            <ul className="relative space-y-3" aria-label="Sources">
              {SOURCES.map(({ id, icon: Icon, name, meta, quote }) => {
                const on = id === activeSrc;
                return (
                  <li
                    key={id}
                    ref={(el) => {
                      srcRefs.current[id] = el;
                    }}
                    data-on={on}
                    className="gg-src rounded-2xl border border-line bg-surface p-4"
                  >
                    <div className="flex items-center gap-3">
                      <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${id === "you" ? "bg-accent text-accent-ink" : "bg-accent-soft text-accent"}`}>
                        <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold text-foreground">{name}</span>
                        <span className="block font-mono text-[11px] text-muted">{meta}</span>
                      </span>
                    </div>
                    <p className="gg-quote mt-3 border-l-2 pl-3 text-[13px] leading-relaxed text-muted">{quote}</p>
                  </li>
                );
              })}
            </ul>

            <div className="hidden lg:block" />

            <ol className="relative space-y-3 self-center" aria-label="Post sentences">
              {LINES.map((line, i) => (
                <li key={line.text}>
                  <button
                    type="button"
                    ref={(el) => {
                      lineRefs.current[i] = el;
                    }}
                    data-on={i === active}
                    aria-pressed={i === active}
                    onMouseEnter={() => {
                      setHeld(true);
                      setActive(i);
                    }}
                    onMouseLeave={() => setHeld(false)}
                    onFocus={() => {
                      setHeld(true);
                      setActive(i);
                    }}
                    onBlur={() => setHeld(false)}
                    onClick={() => setActive(i)}
                    className="gg-line flex min-h-11 w-full cursor-pointer items-start justify-between gap-4 rounded-2xl border border-line bg-surface px-4 py-3.5 text-left"
                  >
                    <span className="text-[15px] leading-relaxed text-foreground">{line.text}</span>
                    <span className={`mt-0.5 shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold ${TONE_PILL[line.tone]}`}>
                      {line.label}
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
