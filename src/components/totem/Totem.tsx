"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { usePathname } from "next/navigation";
import { Moon, X } from "lucide-react";
import { CHEER, tintFor, tipsFor, totem, useTotem } from "./totem-store";

const INK = "#1d1812";
const SHADE = "rgba(29,24,18,.14)";
const GLOSS = "rgba(255,255,255,.38)";
const BLUSH = "#ff6b8b";
const HAT = "#fcd34d";
const HAT_SHADE = "#f59e0b";
const RIM = "rgba(255,255,255,.28)"; // keeps the dark shoes visible on the night sky
const LINE = { stroke: INK, strokeWidth: 3.5, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

// The brand totem: a chubby ledger page (dog-eared at the bottom right) in a builder's hard hat,
// with stubby arms and legs. Shape, face and proportions never change; only the body colour does.
export function TotemFigure({ tint }: { tint: string }) {
  return (
    <svg viewBox="0 4 142 170" className="tt-body" style={{ color: tint }} aria-hidden="true">
      {/* legs and shoes, tucked behind the body */}
      {[46, 80].map((x) => (
        <g key={x}>
          <rect x={x} y="140" width="16" height="22" rx="8" fill="currentColor" {...LINE} />
          <ellipse cx={x + (x < 60 ? 5 : 11)} cy="164" rx="12" ry="7" fill={INK} stroke={RIM} strokeWidth="1.5" />
        </g>
      ))}
      {/* arms: the right one waves while the totem talks */}
      <g className="tt-arm tt-arm-l">
        <ellipse cx="17" cy="118" rx="8.5" ry="13" transform="rotate(28 17 118)" fill="currentColor" {...LINE} />
      </g>
      <g className="tt-arm tt-arm-r">
        <ellipse cx="125" cy="118" rx="8.5" ry="13" transform="rotate(-28 125 118)" fill="currentColor" {...LINE} />
      </g>
      {/* body: a rounded ledger page */}
      <path d="M52 40 H90 Q122 40 122 72 V128 L100 154 H52 Q20 154 20 122 V72 Q20 40 52 40 Z" fill="currentColor" {...LINE} />
      <ellipse cx="38" cy="72" rx="7" ry="15" transform="rotate(18 38 72)" fill={GLOSS} />
      <path d="M40 130 H66 M40 140 H58" stroke={SHADE} strokeWidth="4.5" strokeLinecap="round" />
      <path d="M122 128 L100 154 V140 Q100 128 112 128 Z" fill={GLOSS} {...LINE} />
      {/* face */}
      {[54, 88].map((cx) => (
        <g key={cx}>
          <g className="tt-eye">
            <g className="tt-pupil">
              <ellipse cx={cx} cy="88" rx="9.5" ry="11.5" fill={INK} />
              <circle cx={cx + 3} cy="84" r="3.6" fill="#fff" />
              <circle cx={cx - 3} cy="92.5" r="1.6" fill="#fff" />
            </g>
          </g>
          <path className="tt-lid" d={`M${cx - 9} 89 Q${cx} 96 ${cx + 9} 89`} fill="none" {...LINE} />
        </g>
      ))}
      <ellipse cx="40" cy="104" rx="7" ry="4.2" fill={BLUSH} opacity=".5" />
      <ellipse cx="102" cy="104" rx="7" ry="4.2" fill={BLUSH} opacity=".5" />
      <path className="tt-smile" d="M64 103 Q71 110 78 103" fill="none" {...LINE} />
      <g className="tt-talk">
        <path d="M63 102 Q71 117 79 102 Z" fill={INK} {...LINE} />
        <ellipse cx="71" cy="109.5" rx="4" ry="2.4" fill={BLUSH} />
      </g>
      {/* builder's hard hat, worn: the brim wraps the top of the head */}
      <g className="tt-hat" transform="rotate(-6 71 46)">
        <path d="M38 46 Q38 12 71 12 Q104 12 104 46 Z" fill={HAT} {...LINE} strokeWidth="3" />
        <path d="M65 13 Q71 11.5 77 13 V45 H65 Z" fill={HAT_SHADE} />
        <path d="M49 22 Q44 30 44 40" fill="none" stroke="rgba(255,255,255,.7)" strokeWidth="3.5" strokeLinecap="round" />
        <rect x="26" y="41" width="90" height="9" rx="4.5" fill={HAT} {...LINE} strokeWidth="3" />
      </g>
    </svg>
  );
}

let introPlayedThisVisit = false;
const INTRO_SHOW_MS = 14000;
const INTRO =
  "Hi, I'm Tally. I help you write, review and publish LinkedIn posts from one place. I'll share a tip now and then; click me any time.";

function TipBubble({ id, tips, side }: { id: string; tips: string[]; side: "left" | "right" }) {
  const { tip, dnd, intro } = useTotem();
  const box = useRef<HTMLDivElement>(null);

  // Near the edge of a small screen the bubble slides back into view; its pointer stays on Tally.
  useLayoutEffect(() => {
    const el = box.current!;
    el.style.setProperty("--dx", "0px");
    const r = el.getBoundingClientRect();
    const right = Math.min(0, document.documentElement.clientWidth - 12 - r.right);
    el.style.setProperty("--dx", `${Math.round(Math.max(12 - r.left, right))}px`);
  }, [tip, dnd, intro]);

  return (
    <div ref={box} id={id} className="tt-bubble" data-side={side} role="status">
      <button type="button" className="tt-x" aria-label="Close tip" onClick={() => totem.set({ open: false })}>
        <X className="h-3.5 w-3.5" />
      </button>
      <p className="pr-6 text-[14px] leading-snug text-foreground">
        {dnd
          ? "Do not disturb is on. I'll stay quiet and won't show tips."
          : intro
            ? INTRO
            : tips[Math.max(0, tip) % tips.length]}
      </p>
      <div className="mt-2.5 flex flex-wrap items-center gap-2">
        {!dnd && (intro || tips.length > 1) && (
          <button type="button" className="tt-btn tt-btn-main" onClick={() => totem.nextTip(tips.length)}>
            {intro ? "Show me a tip" : "Next tip"}
          </button>
        )}
        <button
          type="button"
          className="tt-btn"
          aria-pressed={dnd}
          onClick={() => {
            totem.setDnd(!dnd);
            if (!dnd) totem.set({ open: false, intro: false });
          }}
        >
          <Moon className="h-3 w-3" />
          {dnd ? "Turn off do not disturb" : "Do not disturb"}
        </button>
      </div>
    </div>
  );
}

// Tips that show up on their own must never sit on top of something the visitor may want to press.
function bubbleCoversControl() {
  const b = document.querySelector(".tt-bubble")?.getBoundingClientRect();
  if (!b) return false;
  return Array.from(document.querySelectorAll<HTMLElement>("a, button, input, textarea, select")).some((el) => {
    if (el.closest(".tt")) return false;
    const style = window.getComputedStyle(el);
    if (style.pointerEvents === "none" || style.visibility === "hidden" || Number(style.opacity) === 0) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.bottom > b.top && r.top < b.bottom && r.right > b.left && r.left < b.right;
  });
}

// Wait for the bubble to lay out (it fades in from transparent, so a withdrawn one is never seen).
const afterLayout = (fn: () => void) => requestAnimationFrame(() => requestAnimationFrame(fn));

const LEAP_MS = 720;
const HOP_MS = 2600;
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Eyes follow the pointer; it leaps out when touched, hops out on its own every so often,
// and a click opens the next tip, or closes the open one.
function useTotemInstance(tipsCount: number, idleMin: number, idleMax: number) {
  const rootRef = useRef<HTMLDivElement>(null);

  // A leap interrupts an idle hop; a second leap while one is playing is ignored.
  const play = useCallback((kind: "leap" | "hop") => {
    const el = rootRef.current;
    if (!el || el.hasAttribute("data-leap") || reducedMotion()) return;
    if (kind === "hop" && el.hasAttribute("data-hop")) return;
    el.removeAttribute("data-hop");
    el.setAttribute(`data-${kind}`, "");
    window.setTimeout(() => el.removeAttribute(`data-${kind}`), kind === "leap" ? LEAP_MS : HOP_MS);
  }, []);

  // Nobody sees a totem that is scrolled away, hidden, or told not to disturb.
  const mayMove = useCallback(() => {
    const el = rootRef.current;
    if (!el || el.hasAttribute("data-hidden") || totem.get().dnd || document.hidden) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.bottom > 0 && r.top < window.innerHeight;
  }, []);

  useEffect(() => {
    let timer = 0;
    const tick = () => {
      if (mayMove() && !totem.get().open && !rootRef.current!.matches(":hover")) play("hop");
      timer = window.setTimeout(tick, idleMin + Math.random() * (idleMax - idleMin));
    };
    timer = window.setTimeout(tick, 3500);
    return () => window.clearTimeout(timer);
  }, [play, mayMove, idleMin, idleMax]);

  useEffect(() => {
    const cheer = () => {
      if (mayMove()) play("leap");
    };
    window.addEventListener(CHEER, cheer);
    return () => window.removeEventListener(CHEER, cheer);
  }, [play, mayMove]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let frame = 0;
    let x = 0;
    let y = 0;
    const paint = () => {
      frame = 0;
      const b = root.getBoundingClientRect();
      const dx = Math.max(-1, Math.min(1, (x - (b.left + b.width / 2)) / 320));
      const dy = Math.max(-1, Math.min(1, (y - (b.top + b.height / 3)) / 320));
      root.style.setProperty("--mx", dx.toFixed(2));
      root.style.setProperty("--my", dy.toFixed(2));
    };
    const onMove = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
      if (!frame) frame = requestAnimationFrame(paint);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  const onClick = () => {
    const s = totem.get();
    if (s.open) {
      totem.set({ open: false, intro: false });
      return;
    }
    play("leap");
    if (s.dnd) totem.set({ open: true });
    else totem.nextTip(tipsCount);
  };

  return { rootRef, play, onClick };
}

function TotemButton({
  bubbleId,
  showing,
  tint,
  play,
  onClick,
}: {
  bubbleId: string;
  showing: boolean; // this totem's own bubble is on screen
  tint: string;
  play: (kind: "leap" | "hop") => void;
  onClick: () => void;
}) {
  const { dnd } = useTotem();
  return (
    <button
      type="button"
      className="tt-hit"
      aria-label={dnd ? "Tally, the DraftLedger guide (do not disturb is on)" : "Tally, the DraftLedger guide: show a tip"}
      aria-expanded={showing}
      aria-controls={showing ? bubbleId : undefined}
      onClick={onClick}
      onPointerEnter={() => play("leap")}
      onFocus={() => play("leap")}
    >
      <span className="tt-clip">
        <TotemFigure tint={tint} />
        <span className="tt-z" aria-hidden="true">
          z<span>z</span>
        </span>
      </span>
    </button>
  );
}

function moodOf(open: boolean, dnd: boolean) {
  return dnd ? "sleep" : open ? "talk" : "idle";
}

// How many in-scene totems are on screen; the corner one hides while there are any.
const countHome = (change: 1 | -1) => totem.set({ homes: Math.max(0, totem.get().homes + change) });

// A totem placed inside a scene: the little paper plane on the inner pages.
export function TotemHome({ className = "" }: { className?: string }) {
  const path = usePathname();
  const tips = tipsFor(path);
  const { open, dnd } = useTotem();
  const { rootRef, play, onClick } = useTotemInstance(tips.length, 5500, 9500);
  const [inView, setInView] = useState(false);
  const bubbleId = useId();

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    let counted = false;
    // On iPhones the page also shows through the glass address bar, below what the browser counts as the screen.
    const rootMargin = CSS.supports("-webkit-touch-callout", "none") ? "0px 0px 100px" : "0px";
    const io = new IntersectionObserver(
      ([e]) => {
        const visible = e.isIntersecting && e.boundingClientRect.width > 0;
        setInView(visible);
        if (visible !== counted) {
          counted = visible;
          countHome(visible ? 1 : -1);
        }
      },
      { rootMargin }
    );
    io.observe(el);
    return () => {
      io.disconnect();
      if (counted) countHome(-1);
    };
  }, [rootRef]);

  return (
    <div ref={rootRef} className={`tt tt-home ${className}`} data-mood={moodOf(open, dnd)}>
      <TotemButton bubbleId={bubbleId} showing={open && inView} tint={tintFor(path)} play={play} onClick={onClick} />
      {open && inView && <TipBubble id={bubbleId} tips={tips} side="right" />}
    </div>
  );
}

// An invisible mark in a tall scene: when it scrolls in from below, the story there has just landed and Tally cheers.
export function TotemCheer({ at }: { at: string }) {
  const mark = useRef<HTMLElement>(null);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && e.boundingClientRect.top > window.innerHeight / 2) totem.cheer();
    });
    io.observe(mark.current!);
    return () => io.disconnect();
  }, []);
  return <i ref={mark} aria-hidden="true" style={{ position: "absolute", top: at, width: 1, height: 1 }} />;
}

// In the homepage flight the 3D scene draws Tally; this button rides along with the drawing, so it stays clickable.
export function totemAboard(aboard: boolean) {
  countHome(aboard ? 1 : -1);
  totem.set({ aboard });
}

export function TotemSeat() {
  const tips = tipsFor("/");
  const { open, dnd, aboard } = useTotem();
  const bubbleId = useId();
  return (
    <div className="tt tt-home tt-seat" data-seat hidden={!aboard}>
      <button
        type="button"
        aria-label={dnd ? "Tally, the DraftLedger guide (do not disturb is on)" : "Tally, the DraftLedger guide: show a tip"}
        aria-expanded={aboard && open}
        aria-controls={aboard && open ? bubbleId : undefined}
        onClick={() => {
          const s = totem.get();
          if (s.open) totem.set({ open: false, intro: false });
          else if (s.dnd) totem.set({ open: true });
          else totem.nextTip(tips.length);
        }}
      />
      {aboard && open && <TipBubble id={bubbleId} tips={tips} side="left" />}
    </div>
  );
}

const FIRST_TIP_MS = 14000;
const TIP_EVERY_MS = 55000;
const TIP_SHOW_MS = 9000;
const MAX_AUTO_TIPS = 3;

// The corner totem, in the root layout: shows whenever no in-scene totem is on screen,
// and offers a tip now and then unless do-not-disturb is on.
export function TotemDock() {
  const path = usePathname();
  const tips = tipsFor(path);
  const { open, dnd, homes } = useTotem();
  // The corner one hops out less often: it sits beside whatever you are reading.
  const { rootRef, play, onClick } = useTotemInstance(tips.length, 16000, 28000);
  const [dockReady, setDockReady] = useState(false);
  const bubbleId = useId();
  const hidden = !dockReady || homes > 0;

  useEffect(() => {
    totem.loadDnd();
    let f1 = 0;
    let f2 = 0;
    f1 = requestAnimationFrame(() => {
      f2 = requestAnimationFrame(() => setDockReady(true));
    });
    return () => {
      cancelAnimationFrame(f1);
      cancelAnimationFrame(f2);
    };
  }, []);

  // Close any tip and start the tip count again on a new page.
  useEffect(() => {
    totem.set({ open: false, tip: -1 });
  }, [path]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && totem.get().open) totem.set({ open: false, intro: false });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // A bubble left open would drift over whatever is being read, so scrolling on closes it.
  useEffect(() => {
    if (!open) return;
    const from = window.scrollY;
    const onScroll = () => {
      if (Math.abs(window.scrollY - from) < 140 || document.querySelector(".tt:focus-within")) return;
      totem.set({ open: false, intro: false });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [open]);

  // Say hello once per visit, on the overview page.
  useEffect(() => {
    if (path !== "/" || !dockReady || introPlayedThisVisit) return;
    let close = 0;
    const hello = window.setTimeout(() => {
      const s = totem.get();
      if (s.dnd || s.open || s.homes > 0 || document.hidden || window.scrollY > 160) return;
      play("leap");
      totem.set({ open: true, intro: true, tip: -1 });
      afterLayout(() => {
        if (bubbleCoversControl()) totem.set({ open: false, intro: false });
        else introPlayedThisVisit = true;
      });
      close = window.setTimeout(() => {
        if (!totem.get().intro || document.querySelector(".tt:hover, .tt:focus-within")) return;
        totem.set({ open: false, intro: false });
      }, INTRO_SHOW_MS);
    }, 1600);
    return () => {
      window.clearTimeout(hello);
      window.clearTimeout(close);
    };
  }, [path, dockReady, play]);

  useEffect(() => {
    let shown = 0;
    let closeTimer = 0;
    const busy = () => {
      const a = document.activeElement as HTMLElement | null;
      return !!a && (a.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName));
    };
    const offer = () => {
      const s = totem.get();
      if (s.dnd || s.open || document.hidden || busy() || shown >= MAX_AUTO_TIPS) return;
      shown += 1;
      totem.nextTip(tips.length);
      afterLayout(() => {
        if (!bubbleCoversControl()) return;
        shown -= 1; // try again at the next interval, maybe after the visitor has scrolled
        totem.set({ open: false });
      });
      // Close it again unless the visitor is reading it (pointer or focus on the totem).
      closeTimer = window.setTimeout(() => {
        const root = rootRef.current;
        const home = document.querySelector(".tt-home:hover, .tt-home:focus-within");
        if (root?.matches(":hover, :focus-within") || home) return;
        totem.set({ open: false, intro: false });
      }, TIP_SHOW_MS);
    };
    const first = window.setTimeout(offer, FIRST_TIP_MS);
    const every = window.setInterval(offer, TIP_EVERY_MS);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(every);
      window.clearTimeout(closeTimer);
    };
  }, [path, tips.length, rootRef]);

  return (
    <div
      ref={rootRef}
      className="tt tt-dock"
      data-mood={moodOf(open, dnd)}
      data-pending={!dockReady || undefined}
      data-hidden={hidden || undefined}
      inert={hidden || undefined}
      style={{ "--tint": tintFor(path) } as CSSProperties}
    >
      {open && !hidden && <TipBubble id={bubbleId} tips={tips} side="right" />}
      <TotemButton bubbleId={bubbleId} showing={open && !hidden} tint={tintFor(path)} play={play} onClick={onClick} />
    </div>
  );
}
