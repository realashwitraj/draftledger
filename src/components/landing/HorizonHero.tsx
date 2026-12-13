"use client";

import { Fragment, useEffect, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { FileSpreadsheet, FileText, Globe, ImageIcon, Mic, NotebookPen } from "lucide-react";
import { SITE_CONFIG } from "@/lib/site-config";
import { TotemHome } from "@/components/totem/Totem";
import { TOTEM_TINTS } from "@/components/totem/totem-store";
import { startHeroScene } from "./hero-scene";

// Source files scattered over the scene; x/y are % of the scene box, r a resting tilt, z the parallax depth.
// Each one is also a "story": while it is active, ink streams from it and the post quotes it.
const SOURCES = [
  { icon: FileText, name: "Q4_buyer_interviews.pdf", meta: "14 interviews · 22 pages", x: 22, y: 17, r: -6, d: 0, z: 14,
    word: "interview notes", line: "Eleven of the fourteen buyers we interviewed said the project slipped in week one, not week eight.", cite: "[1] interviews, p. 7" },
  { icon: Mic, name: "founder_memo.m4a", meta: "Voice note · 2:41", x: 76, y: 11, r: 5, d: 70, z: 22,
    word: "voice memos", line: "Our founder calls the first week of a project the week we stop guessing.", cite: "[2] memo at 1:12" },
  { icon: Globe, name: "Pricing study", meta: "Web page · fetched", x: 86, y: 33, r: -3, d: 130, z: 9, wide: true,
    word: "web pages", line: "Per-seat pricing lost a third of trial users at the checkout page.", cite: "[3] pricing study" },
  { icon: NotebookPen, name: "kickoff_notes.docx", meta: "Memo · 3 pages", x: 14, y: 40, r: 4, d: 170, z: 18, wide: true,
    word: "meeting notes", line: "At kickoff we agreed to write every decision down before anyone starts.", cite: "[4] kickoff notes" },
  { icon: ImageIcon, name: "churn_dashboard.png", meta: "Screenshot", x: 48, y: 27, r: 2, d: 210, z: 26,
    word: "dashboards", line: "Accounts that skipped the kickoff call churned at twice the rate.", cite: "[5] churn dashboard" },
  { icon: FileSpreadsheet, name: "pipeline.csv", meta: "418 rows", x: 62, y: 45, r: -5, d: 240, z: 12, wide: true,
    word: "spreadsheets", line: "Deals with a written plan closed eleven days sooner.", cite: "[6] pipeline.csv" },
];
const CYCLE = [0, 4, 1, 5, 3, 2];


const STORY_MS = 4600;
const TITLE = ["LinkedIn", "posts", "written", "from", "your\u00a0own"];

export function HorizonHero() {
  const trackRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pRef = useRef(0);
  const storyRef = useRef(CYCLE[0]);
  const [story, setStory] = useState(CYCLE[0]);
  const [swaps, setSwaps] = useState(0);

  useEffect(() => {
    const track = trackRef.current;
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!track || !stage || !canvas) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const narrow = window.matchMedia("(max-width: 1023px)");
    let frame = 0;
    let stopScene: (() => void) | null = null;
    let inView = true;
    let targetP = 0;
    let curP = 0;
    let lastT = 0;

    const readTarget = () => {
      const rect = track.getBoundingClientRect();
      const travel = rect.height - window.innerHeight;
      targetP = reduce.matches ? 1 : travel > 0 ? Math.min(1, Math.max(0, -rect.top / travel)) : 1;
    };
    const tick = (now: number) => {
      frame = 0;
      if (reduce.matches) {
        curP = targetP = 1;
        lastT = 0;
      } else {
        const dt = Math.min(0.05, (now - (lastT || now)) / 1000);
        lastT = now;
        const alpha = 1 - Math.exp(-28 * dt);
        curP += (targetP - curP) * alpha;
        if (Math.abs(targetP - curP) < 0.0005) {
          curP = targetP;
          lastT = 0;
        } else {
          frame = requestAnimationFrame(tick);
        }
      }
      const postPhase = !reduce.matches && curP > 0.30;
      if (stage.dataset.postPhase !== (postPhase ? "true" : "false")) {
        stage.dataset.postPhase = postPhase ? "true" : "false";
      }
      pRef.current = curP;
      stage.style.setProperty("--p", curP.toFixed(4));
    };
    const schedule = () => {
      readTarget();
      if (!frame) frame = requestAnimationFrame(tick);
    };
    const syncScene = () => {
      stopScene?.();
      stopScene = reduce.matches ? null : startHeroScene(canvas, stage, () => pRef.current, () => storyRef.current);
      readTarget();
      curP = targetP;
      pRef.current = curP;
      stage.dataset.postPhase = !reduce.matches && curP > 0.30 ? "true" : "false";
      stage.style.setProperty("--p", curP.toFixed(4));
    };

    // The hero runs on its own: every few seconds the next file takes over the post.
    let step = 0;
    const timer = window.setInterval(() => {
      if (reduce.matches || !inView || document.hidden || pRef.current > 0.6) return;
      const order = narrow.matches ? CYCLE.filter((i) => !SOURCES[i].wide) : CYCLE;
      step = (step + 1) % order.length;
      storyRef.current = order[step];
      setStory(order[step]);
      setSwaps((n) => n + 1);
    }, STORY_MS);
    const io = new IntersectionObserver(([e]) => (inView = e.isIntersecting));
    io.observe(stage);

    const syncMedia = () => {
      if (narrow.matches && SOURCES[storyRef.current]?.wide) {
        storyRef.current = CYCLE[0];
        setStory(CYCLE[0]);
      }
      schedule();
    };

    syncScene();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", syncMedia);
    narrow.addEventListener("change", syncMedia);
    reduce.addEventListener("change", syncScene);
    return () => {
      cancelAnimationFrame(frame);
      window.clearInterval(timer);
      io.disconnect();
      stopScene?.();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", syncMedia);
      narrow.removeEventListener("change", syncMedia);
      reduce.removeEventListener("change", syncScene);
    };
  }, []);

  const s = SOURCES[story];
  const words = s.line.split(" ");
  const markDelay = `${words.length * 32 + 250}ms`;

  return (
    <section ref={trackRef} className="hz-track" aria-labelledby="hero-title">
      <div ref={stageRef} className="hz-stage grain">
        <div className="hz-sky" aria-hidden="true" />
        <div className="hz-sun" aria-hidden="true" />
        <div className="hz-moon" aria-hidden="true" />
        <div className="hz-clouds" aria-hidden="true">
          <span />
          <span />
          <span />
          <span />
        </div>
        <canvas ref={canvasRef} className="hz-canvas" aria-hidden="true" />
        <div className="hz-glow" aria-hidden="true" />
        <TotemHome tint={TOTEM_TINTS[story]} className="tt-horizon" introduce />
        <div className="hz-horizon" aria-hidden="true" />

        <div className="pointer-events-none relative mx-auto grid h-full w-full max-w-6xl grid-rows-[auto_minmax(0,1fr)] px-[max(16px,env(safe-area-inset-left,0px))] pt-[78px] sm:px-8 sm:pt-[92px] lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:grid-rows-1 lg:gap-10 lg:pt-24 xl:max-w-[88rem] xl:px-16">
          <div className="hz-hero-copy pointer-events-none relative z-[4] self-start pb-2 sm:pb-5 lg:my-auto lg:self-auto lg:pb-[calc(var(--horizon-h)+1.25rem)] xl:pb-[calc(var(--horizon-h)+2rem)] [&>*]:pointer-events-auto">
            <h1
              id="hero-title"
              className="font-serif text-[2.1rem] leading-[1.02] tracking-[-0.035em] text-foreground sm:text-[clamp(2.25rem,5.2vw,4.25rem)]"
            >
              <span className="sr-only">LinkedIn posts written from your own files.</span>
              <span aria-hidden="true">
                {TITLE.map((word, i) => (
                  <Fragment key={word}>
                    <span className="hz-w" style={{ "--i": i } as CSSProperties}>
                      {word}
                    </span>{" "}
                  </Fragment>
                ))}
                <span key={story} className="hz-rot" data-swap={swaps > 0 || undefined}>
                  {`${s.word}.`.split("").map((ch, i) => (
                    <span key={i} className="hz-ch" style={{ "--i": i } as CSSProperties}>
                      {ch === " " ? " " : ch}
                    </span>
                  ))}
                  <svg viewBox="0 0 300 24" preserveAspectRatio="none">
                    <path d="M3 17 C 60 6, 120 5, 170 10 S 260 20, 297 7" pathLength={1} />
                  </svg>
                </span>
              </span>
            </h1>
            <p className="hz-rise mt-3 max-w-[34rem] text-[15px] leading-[1.48] text-muted sm:mt-6 sm:text-lg sm:leading-relaxed">
              Drop in call notes, PDFs, voice memos or links, and add your own
              take. DraftLedger writes the post, a PDF carousel and an
              infographic, and shows the source behind every sentence before
              you approve anything.
            </p>
            <div className="hz-rise mt-4 flex flex-col gap-2 sm:mt-7 sm:flex-row sm:flex-wrap sm:gap-3" style={{ "--d": "120ms" } as CSSProperties}>
              <Link
                href="/app"
                className="btn-press btn-shine inline-flex min-h-11 items-center justify-center rounded-lg bg-accent px-5 text-sm font-semibold text-accent-ink sm:min-h-12"
              >
                Open the Studio
              </Link>
              <a
                href={SITE_CONFIG.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-press inline-flex min-h-11 items-center justify-center rounded-lg border border-line bg-surface px-5 text-sm font-medium text-foreground hover:border-rule sm:min-h-12"
              >
                Read the code on GitHub
              </a>
            </div>
            <p className="hz-rise mt-5 hidden max-w-md text-sm text-muted sm:block" style={{ "--d": "200ms" } as CSSProperties}>
              Free and MIT licensed. Works with Gemini, OpenAI, Claude,
              OpenRouter, or no API key at all.
            </p>
          </div>

          <div className="hz-scene -mx-4 sm:-mx-8 lg:mx-0">
            {SOURCES.map(({ icon: Icon, name, meta, x, y, r, d, z, wide }, i) => (
              <div
                key={name}
                className="hz-card"
                aria-hidden="true"
                data-wide={wide || undefined}
                style={{ "--dx": x, "--dy": y, "--dr": r, "--z": z } as CSSProperties}
              >
                <div className="hz-par" data-active={i === story}>
                  <div
                    className="hz-card-in flex items-center gap-3 rounded-xl border border-line bg-surface px-3.5 py-3 shadow-[var(--card-shadow)]"
                    style={{ "--d": `${d}ms` } as CSSProperties}
                  >
                    <span className="hz-ico grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-accent-soft text-accent">
                      <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} />
                    </span>
                    <span className="min-w-0">
                      <span className="block whitespace-nowrap text-[13px] font-semibold text-foreground">
                        {name}
                      </span>
                      <span className="block whitespace-nowrap text-xs text-muted">{meta}</span>
                    </span>
                  </div>
                </div>
              </div>
            ))}

            <article className="hz-post rounded-2xl border border-line bg-surface p-4 shadow-[var(--card-shadow)] sm:p-5">
              <header className="flex items-center gap-3" aria-hidden="true">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-accent text-sm font-semibold text-accent-ink">
                  You
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-foreground">Your LinkedIn post</span>
                  <span className="block text-xs text-muted">Writing from {s.name}</span>
                </span>
                <span className="hz-meter font-mono text-[11px] text-muted">
                  <span key={story} className="hz-meter-bar" />
                  grounded
                </span>
              </header>
              <div key={story} aria-hidden="true" className="hz-post-body mt-4 min-h-[4.9rem] text-[15px] leading-relaxed text-foreground">
                <span className="hz-mark" style={{ "--hd": markDelay } as CSSProperties}>
                  {words.map((word, i) => (
                    <Fragment key={i}>
                      <span className="hz-sw" style={{ "--i": i } as CSSProperties}>
                        {word}
                      </span>{" "}
                    </Fragment>
                  ))}
                </span>
                <span
                  className="hz-cite inline-block rounded-full bg-ok/15 px-2 py-0.5 align-middle font-mono text-[11px] font-semibold text-ok"
                  style={{ "--hd": markDelay } as CSSProperties}
                >
                  {s.cite}
                </span>
              </div>
            </article>
          </div>
        </div>
      </div>
    </section>
  );
}
