"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { TotemFigure, TotemSeat, totemAboard } from "@/components/totem/Totem";
import { PaperPlane } from "./PaperPlane";

const TAGS = [
  { text: "Projects fail in the first week, not the last.", note: "Your opinion", kind: "mine" },
  { text: "Eleven of fourteen buyers said theirs slipped early.", note: "Q4_interviews.pdf", kind: "source" },
  { text: "In today's fast-paced business landscape...", note: "Sounds like AI, so cut it", kind: "flag" },
];

// Without motion (or without JavaScript or WebGL) this reads as a plain page: a first screen, then four steps.
// With motion, the scene pins it and plays the same words along the flight.
export function FlightHero() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current;
    const html = document.documentElement;
    if (!el || html.dataset.motion !== "full") return;
    let stop: (() => void) | undefined;
    let left = false;
    import("@/lib/flight-scene")
      .then(({ startFlight }) => {
        if (left) return;
        stop = startFlight(el, totemAboard);
        el.dataset.flying = "";
      })
      .catch(() => {
        html.dataset.motion = "still";
      });
    return () => {
      left = true;
      stop?.();
      delete el.dataset.flying;
    };
  }, []);

  return (
    <section ref={root} className="flight" aria-label="How DraftLedger works, from idea to LinkedIn">
      <div className="flight-stage" data-stage>
        <div className="sky-sun" aria-hidden="true" />
        <div className="flight-first">
          <div data-say className="say say-0">
            <h1>
              From idea <br />
              to LinkedIn, <br />
              in <em>one place.</em>
            </h1>
            <p>
              DraftLedger writes your posts, carousels and infographics, helps you review every line, then schedules and
              publishes them.
            </p>
            <div className="say-actions">
              <Link href="/app" className="btn-go">
                Open the Studio
              </Link>
              <a href="#studio" className="btn-quiet">
                See how it works
              </a>
            </div>
          </div>
          <PaperPlane className="flight-still" />
        </div>
        <div data-say className="say say-1">
          <h2>
            Start with <em>anything.</em>
          </h2>
          <p>A topic, an opinion, a link, a file or a voice note. One sentence is enough to begin.</p>
        </div>
        <div data-say className="say say-2">
          <h2>
            It writes the <em>first draft.</em>
          </h2>
          <p>
            A post, a carousel and an infographic, in your voice. Use Gemini, OpenAI, Claude or OpenRouter, or the
            built-in writer that needs no key.
          </p>
        </div>
        <svg data-strings className="flight-strings" aria-hidden="true" />
        <div data-say className="say say-3">
          <h2>
            You review <em>every line.</em>
          </h2>
        </div>
        <ul className="flight-tags">
          {TAGS.map((t) => (
            <li key={t.text} data-tag data-kind={t.kind}>
              <span>{t.text}</span>
              <small>{t.note}</small>
            </li>
          ))}
        </ul>
        <div data-say className="say say-4">
          <h2>
            It publishes when <em>you</em> say so.
          </h2>
          <p>Post it now or schedule the week. It goes out through LinkedIn&apos;s official API, and only after you approve.</p>
          <span className="approve" data-approve>
            <i>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M5 12.5L10 17.5L19 7" />
              </svg>
            </i>
            Approved by you
          </span>
        </div>
        <TotemSeat />
        <span data-art hidden>
          <TotemFigure tint="#f59e0b" />
        </span>
      </div>
    </section>
  );
}
