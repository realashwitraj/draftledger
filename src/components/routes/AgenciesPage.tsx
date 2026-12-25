"use client";

import { useEffect, useRef, useState } from "react";
import { TotemCheer, TotemHome } from "../totem/Totem";
import { totem } from "../totem/totem-store";
import { Actions, Close, type RouteProps } from "./shared";
import { useScrollStep } from "./useScrollStep";

// One idea, three sample clients. Each has its own words, type and colour.
const CLIENTS = [
  { id: "lab", name: "Robotics lab", rule: "Short. Technical. Never cute.", post: "Email quotes: off. Calls: on. Fewer loops, clearer specs." },
  { id: "bakery", name: "Bakery", rule: "Warm, quick, a bit cheeky.", post: "No more quotes by email! Ring us, talk cake, get a price. Done." },
  { id: "law", name: "Law firm", rule: "Measured. No exclamation marks.", post: "We no longer quote by email. A short call settles what three letters cannot." },
];

// The page is a drawer of client folders: switch the client, or scroll, and everything on it changes voice.
export function AgenciesPage({ data, studioUrl }: RouteProps) {
  const [on, setOn] = useState(0);
  const drawer = useRef<HTMLDivElement>(null);
  const go = useScrollStep(drawer, CLIENTS.length, setOn);
  const client = CLIENTS[on];
  const shown = useRef(on);

  // Tally stands on the folder, so a new client makes him jump.
  useEffect(() => {
    if (shown.current !== on) totem.cheer();
    shown.current = on;
  }, [on]);

  return (
    <>
      <section className="ag-hero" data-client={client.id} data-pin>
        <div className="ag-stage">
          <h1>
            {data.heroTitleStart} <em>{data.heroTitleAccent}</em>
          </h1>
          <div className="ag-row">
            <div className="ag-scene" data-pin>
              <div className="ag-drawer" ref={drawer}>
                <TotemHome className="tt-drawer" />
                <div className="ag-tabs" role="group" aria-label="Example clients">
                  {CLIENTS.map((c, i) => (
                    <button key={c.id} type="button" aria-pressed={i === on} onClick={() => go(i)}>
                      {c.name}
                    </button>
                  ))}
                </div>
                <div className="ag-folder" aria-live="polite">
                  <small>The idea: no more quotes by email</small>
                  <p key={client.id}>{client.post}</p>
                  <small>Voice rules: {client.rule}</small>
                </div>
              </div>
            </div>
            <div className="ag-say">
              <p className="rt-lead">{data.heroSubtitle}</p>
              <Actions studioUrl={studioUrl} />
            </div>
          </div>
        </div>
      </section>

      <section className="ag-stalls" aria-labelledby="stalls-title">
        <h2 id="stalls-title">{data.stallsTitle}</h2>
        <ul>
          {data.stalls.map((s) => (
            <li key={s.title}>
              <h3>{s.title}</h3>
              <p>{s.description}</p>
            </li>
          ))}
        </ul>
      </section>

      <section id="how" className="ag-steps" aria-labelledby="steps-title">
        <TotemCheer at="94%" />
        <div className="ag-track">
          <h2 id="steps-title">{data.stepsTitle}</h2>
          <ol>
            {data.steps.map((s, i) => (
              <li key={s.title}>
                <b aria-hidden="true">{i + 1}</b>
                <div>
                  <h3>{s.title}</h3>
                  <p>{s.description}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="ag-faq" aria-labelledby="faq-title">
        <h2 id="faq-title">{data.faqTitle}</h2>
        {data.faqs.map((f) => (
          <details key={f.question}>
            <summary>{f.question}</summary>
            <p>{f.answer}</p>
          </details>
        ))}
      </section>

      <Close data={data} studioUrl={studioUrl} />
    </>
  );
}
