"use client";

import { useEffect, useRef, useState } from "react";
import { totem } from "../totem/totem-store";
import { useScrollStep } from "./useScrollStep";

const SOURCES = [
  { id: "memo", kind: "Call memo", text: "“We lose a day every month just loading files.”" },
  { id: "log", kind: "Changelog", text: "Release 4.2: imports now run while you work." },
  { id: "view", kind: "Your product lead", text: "Fix the boring jobs first. Nobody else will." },
];

const CLAIMS: { text: string; from: string | null }[] = [
  { text: "Some teams lose a day a month to loading files.", from: "memo" },
  { text: "As of this release, imports run while you work.", from: "log" },
  { text: "Trust is won on the boring jobs.", from: "view" },
  { text: "It is the fastest importer on the market.", from: null },
];

// A sample post next to its sources: pick a sentence, or scroll, and a line runs to whatever backs it up.
// Scrolling past the last sentence cuts the one without a source and stamps the post.
export function EvidenceBoard() {
  const [on, setOn] = useState(0);
  const [line, setLine] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const go = useScrollStep(box, CLAIMS.length + 1, setOn);
  const done = on === CLAIMS.length;
  const from = CLAIMS[on]?.from ?? null;

  useEffect(() => {
    if (done) totem.cheer();
  }, [done]);

  useEffect(() => {
    const el = box.current!;
    const draw = () => {
      const a = el.querySelector(`[data-source="${from}"]`)?.getBoundingClientRect();
      const b = el.querySelector(`[data-claim="${on}"]`)?.getBoundingClientRect();
      if (!a || !b || b.left < a.right) return setLine("");
      const o = el.getBoundingClientRect();
      const [x1, y1, x2, y2] = [a.right - o.left, a.top + a.height / 2 - o.top, b.left - o.left, b.top + b.height / 2 - o.top];
      setLine(`M${x1} ${y1}C${(x1 + x2) / 2} ${y1} ${(x1 + x2) / 2} ${y2} ${x2} ${y2}`);
    };
    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(el);
    return () => ro.disconnect();
  }, [on, from]);

  return (
    <div className="te-board" ref={box} data-done={done || undefined}>
      <ul aria-label="Sources">
        {SOURCES.map((s) => (
          <li key={s.id} data-source={s.id} data-on={s.id === from || undefined}>
            <small>{s.kind}</small>
            {s.text}
          </li>
        ))}
      </ul>
      <div className="te-post">
        <small>{done ? "Example post, checked." : `Example post, line ${on + 1} of ${CLAIMS.length}.`}</small>
        {CLAIMS.map((c, i) => (
          <button key={c.text} type="button" data-claim={i} data-bare={!c.from || undefined} aria-pressed={i === on} onClick={() => go(i)}>
            {c.text}
          </button>
        ))}
        <p role="status" data-bare={(!from && !done) || undefined}>
          {done
            ? "Every line is backed. Ready to approve."
            : from
              ? `Backed by: ${SOURCES.find((s) => s.id === from)!.kind.toLowerCase()}`
              : "No source found. Cut it, or attach one."}
        </p>
        <b className="te-stamp" aria-hidden="true">
          Approved
        </b>
      </div>
      <svg aria-hidden="true">{line && <path key={on} d={line} pathLength={1} />}</svg>
    </div>
  );
}
