"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { CalendarClock, CheckCircle2, FileText, Globe, Mic, Upload } from "lucide-react";

function Pill({ tone, children }: { tone: "ok" | "accent" | "danger"; children: ReactNode }) {
  const cls =
    tone === "ok"
      ? "bg-ok/15 text-ok"
      : tone === "accent"
        ? "bg-accent-soft text-accent"
        : "bg-danger/10 text-danger";
  return (
    <span className={`inline-block whitespace-nowrap rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold ${cls}`}>
      {children}
    </span>
  );
}

function SourcesView() {
  const rows = [
    { icon: FileText, name: "Q4_buyer_interviews.pdf", meta: "Text read on your machine" },
    { icon: Mic, name: "founder_memo.m4a", meta: "Transcribed with Gemini" },
    { icon: Globe, name: "Pricing study", meta: "Readable text fetched from the page" },
  ];
  return (
    <div className="space-y-2.5">
      <div className="ch-drop relative grid h-20 place-items-center overflow-hidden rounded-xl border border-dashed border-rule text-xs text-muted">
        <span className="ch-drop-file grid h-9 w-9 place-items-center rounded-lg bg-accent-soft text-accent">
          <Upload className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
        </span>
        <span className="absolute bottom-2">Drop files, paste a link or record a note</span>
      </div>
      <ul className="space-y-2.5">
        {rows.map(({ icon: Icon, name, meta }, i) => (
          <li
            key={name}
            className="flex items-center gap-3 rounded-xl border border-line bg-background px-4 py-3"
            style={{ "--d": `${200 + i * 260}ms` } as CSSProperties}
          >
            <Icon className="h-5 w-5 shrink-0 text-accent" strokeWidth={1.75} aria-hidden="true" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-foreground">{name}</span>
              <span className="block text-xs text-muted">{meta}</span>
              <span className="mt-2 block h-1 overflow-hidden rounded-full bg-line">
                <span className="ch-fill block h-full rounded-full bg-ok" />
              </span>
            </span>
            <span className="ch-pop inline-block shrink-0">
              <Pill tone="ok">Ready</Pill>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const POV = "Projects fail in the first week, not the last. Write the decisions down before anyone starts.";

function ViewView() {
  const models = ["Gemini", "OpenAI", "Claude", "OpenRouter", "No key"];
  return (
    <div className="space-y-4">
      <div>
        <p className="field-label">Topic</p>
        <p className="mt-1.5 rounded-lg border border-line bg-background px-3 py-2.5 text-sm text-foreground">
          Why client projects slip
        </p>
      </div>
      <div>
        <p className="field-label">Your point of view</p>
        <p className="mt-1.5 min-h-[4.25rem] rounded-lg border border-accent/60 bg-background px-3 py-2.5 text-sm leading-relaxed text-foreground">
          {POV.split("").map((c, i) => (
            <span key={i} className="ch-ch" style={{ "--i": i } as CSSProperties}>
              {c}
            </span>
          ))}
          <span className="ch-caret" aria-hidden="true" />
        </p>
      </div>
      <div>
        <p className="field-label">Writes with</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {models.map((m, i) => (
            <span
              key={m}
              className={`rounded-full border px-3 py-1 text-xs font-medium ${
                i === 2 ? "ch-pick border-accent bg-accent-soft text-accent" : "border-line text-muted"
              }`}
            >
              {m}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function AuditView() {
  const lines: Array<[string, "ok" | "accent" | "danger", string]> = [
    ["Eleven of fourteen buyers said the project slipped in week one.", "ok", "[1] source"],
    ["The fix was one written decision log before kickoff.", "accent", "your view"],
    ["Most agencies lose a third of their margin this way.", "danger", "check"],
  ];
  return (
    <div className="space-y-2.5">
      {lines.map(([text, tone, label], i) => (
        <div
          key={text}
          className="ch-scan relative flex items-start justify-between gap-3 overflow-hidden rounded-xl border border-line bg-background px-4 py-3"
          style={{ "--d": `${250 + i * 650}ms` } as CSSProperties}
        >
          <p className="text-sm leading-relaxed text-foreground">{text}</p>
          <span className={`ch-pop inline-block shrink-0 ${tone === "danger" ? "ch-nudge" : ""}`}>
            <Pill tone={tone}>{label}</Pill>
          </span>
        </div>
      ))}
      <p className="ch-pop flex items-center gap-2 pt-1 text-xs text-muted" style={{ "--d": "1700ms" } as CSSProperties}>
        <CheckCircle2 className="h-4 w-4 text-ok" aria-hidden="true" />
        Voice check: no AI phrases found
      </p>
    </div>
  );
}

function ScheduleView() {
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri"];
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
        {days.map((d) => (
          <div
            key={d}
            className={`relative min-w-0 rounded-lg border px-1 py-3 text-center text-xs ${
              d === "Tue" ? "ch-slot border-ok bg-ok/10 font-semibold text-ok" : "border-line text-muted"
            }`}
          >
            {d}
            {d === "Tue" && (
              <>
                <span className="mt-1 block font-mono">08:30</span>
                <span className="ch-token" aria-hidden="true">
                  Post
                </span>
              </>
            )}
          </div>
        ))}
      </div>
      <div className="ch-pop flex items-center gap-3 rounded-xl border border-line bg-background px-4 py-3" style={{ "--d": "900ms" } as CSSProperties}>
        <CalendarClock className="h-5 w-5 shrink-0 text-ok" strokeWidth={1.75} aria-hidden="true" />
        <span className="min-w-0 flex-1 text-sm text-foreground">
          Post + PDF carousel, Tuesday 08:30
        </span>
        <Pill tone="ok">Approved</Pill>
      </div>
      <p className="text-xs leading-relaxed text-muted">
        No LinkedIn connection? Download the text, PDF and PNG and post them yourself.
      </p>
    </div>
  );
}

const CHAPTERS = [
  {
    title: "Add what you already have",
    body: "PDFs, Word memos, spreadsheets, screenshots, voice notes and web pages. Documents are read on your machine; images and audio go through Gemini when you add a key.",
    view: <SourcesView />,
  },
  {
    title: "Say what you think",
    body: "Give a topic and your take in a sentence or two. Pick Gemini, OpenAI, Claude or OpenRouter with your own key, or the built-in writer that needs none.",
    view: <ViewView />,
  },
  {
    title: "Check every sentence",
    body: "Each sentence is matched to the passage it came from or marked as your opinion. A claim with no source is flagged, and a voice check catches phrases that read as AI.",
    view: <AuditView />,
  },
  {
    title: "Approve, then schedule",
    body: "Nothing is posted until you approve it. Put it in the weekly queue and DraftLedger publishes through LinkedIn's official API, or take the files and post them yourself.",
    view: <ScheduleView />,
  },
];

// The mock replays its little sequence each time its step becomes active.
function Frame({ children, playing }: { children: ReactNode; playing: boolean }) {
  return (
    <div
      data-play={playing}
      className="ch-frame rounded-2xl border border-line bg-surface p-5 shadow-[var(--card-shadow)] sm:p-6"
    >
      {children}
    </div>
  );
}

export function ChapterScroll() {
  const [active, setActive] = useState(0);
  const refs = useRef<Array<HTMLElement | null>>([]);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.index));
        }
      },
      { rootMargin: "-45% 0px -45% 0px" }
    );
    refs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  function goTo(i: number) {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    refs.current[i]?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
  }

  return (
    <section
      id="how-it-works"
      aria-labelledby="chapters-title"
      className="relative z-[1] -mt-10 rounded-t-[2.5rem] border-t border-line bg-background pt-20 sm:pt-28"
    >
      <div className="mx-auto w-full max-w-6xl px-[max(16px,env(safe-area-inset-left,0px))] sm:px-8 xl:max-w-[88rem] xl:px-16">
        <h2
          id="chapters-title"
          className="max-w-2xl font-serif text-3xl leading-tight tracking-tight text-foreground [text-wrap:balance] sm:text-[2.75rem]"
        >
          From a folder of files to a scheduled post
        </h2>

        <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16">
          <ol className="min-w-0">
            {CHAPTERS.map((c, i) => (
              <li
                key={c.title}
                ref={(el) => {
                  refs.current[i] = el;
                }}
                data-index={i}
                className="flex flex-col justify-center py-10 lg:min-h-[78svh] lg:py-0"
              >
                <p className="font-mono text-sm text-accent">Step {i + 1} of 4</p>
                <h3 className="mt-3 font-serif text-[clamp(1.75rem,2.6vw,2.25rem)] leading-[1.1] tracking-tight text-foreground [text-wrap:balance]">
                  {c.title}
                </h3>
                <p className="mt-4 max-w-md text-base leading-relaxed text-muted sm:text-lg">{c.body}</p>
                <div className="mt-8 lg:hidden">
                  <Frame playing={i === active}>{c.view}</Frame>
                </div>
              </li>
            ))}
          </ol>

          <div className="hidden lg:block">
            <div className="sticky top-[calc(64px+12svh)] flex gap-6">
              <div className="relative min-h-[26rem] flex-1">
                {CHAPTERS.map((c, i) => (
                  <div
                    key={c.title}
                    className="ch-visual absolute inset-x-0 top-0"
                    data-active={i === active}
                    aria-hidden={i !== active}
                  >
                    <Frame playing={i === active}>{c.view}</Frame>
                  </div>
                ))}
              </div>
              <nav aria-label="Steps" className="flex flex-col">
                {CHAPTERS.map((c, i) => (
                  <button
                    key={c.title}
                    type="button"
                    onClick={() => goTo(i)}
                    aria-label={`Step ${i + 1}: ${c.title}`}
                    aria-current={i === active ? "step" : undefined}
                    className="grid h-11 w-11 cursor-pointer place-items-center"
                  >
                    <span
                      className={`ch-dot block h-2.5 w-2.5 rounded-full ${
                        i === active ? "scale-125 bg-accent" : "bg-rule"
                      }`}
                    />
                  </button>
                ))}
              </nav>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
