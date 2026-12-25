import type { CSSProperties } from "react";
import { TotemCheer, TotemHome } from "../totem/Totem";
import { Actions, Close, type RouteProps } from "./shared";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];

// day, first hour row, last hour row, label, kind. The order is the order in which the week fills up.
const WEEK: [number, number, number, string, ("sit" | "out")?][] = [
  [1, 1, 4, "Client workshop"],
  [3, 1, 3, "Board prep"],
  [2, 2, 5, "Delivery"],
  [4, 2, 4, "Pitch"],
  [5, 2, 4, "Invoices"],
  [3, 4, 8, "Client visit"],
  [1, 7, 9, "Proposal"],
  [2, 6, 7, "Hiring call"],
  [4, 5, 7, "Follow-ups"],
  [5, 6, 8, "Team review"],
  [1, 5, 6, "One sitting", "sit"],
  [2, 1, 1, "Post", "out"],
  [4, 1, 1, "Carousel", "out"],
  [5, 1, 1, "Graphic", "out"],
];

// The page is a weekly planner: client work fills it, and one sitting is enough for LinkedIn.
export function FoundersPage({ data, studioUrl }: RouteProps) {
  return (
    <>
      <section className="fo-hero">
        <div className="fo-top">
          <h1>
            {data.heroTitleStart} <em>{data.heroTitleAccent}</em>
          </h1>
          <div>
            <p className="rt-lead">{data.heroSubtitle}</p>
            <Actions studioUrl={studioUrl} />
          </div>
        </div>
      </section>

      <section className="fo-scene" aria-label="Your week, with one sitting for LinkedIn">
        <TotemCheer at="93%" />
        <div className="fo-stage">
          <ol className="fo-captions">
            <li>Your week is already full.</li>
            <li>One sitting is enough to write, check and approve.</li>
            <li>Then three posts go out, each on its own day.</li>
          </ol>
          <div className="fo-desk">
            <TotemHome className="tt-desk" />
            <div className="fo-week" aria-hidden="true">
              {DAYS.map((d, i) => (
                <span key={d} className="fo-day" style={{ gridColumn: i + 2 }}>
                  {d}
                </span>
              ))}
              {Array.from({ length: 9 }, (_, i) => (
                <small key={i} style={{ gridRow: i + 2 }}>
                  {i + 9}:00
                </small>
              ))}
              {WEEK.map(([day, from, to, label, kind], i) => (
                <b
                  key={label}
                  data-kind={kind}
                  style={{ gridColumn: day + 1, gridRow: `${from + 1} / ${to + 2}`, "--i": i } as CSSProperties}
                >
                  <span>{label}</span>
                </b>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="fo-todo" aria-labelledby="stalls-title">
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

      <section id="how" className="fo-sitting" aria-labelledby="steps-title">
        <TotemCheer at="89%" />
        <div className="fo-bench">
          <h2 id="steps-title">{data.stepsTitle}</h2>
          <ol>
            {data.steps.map((s, i) => (
              <li key={s.title}>
                <div aria-hidden="true">
                  {i === 0 && <q>Buyers remember the mess you named.</q>}
                  {i === 1 && ["Post", "Carousel", "Graphic"].map((x) => <span key={x}>{x}</span>)}
                  {i === 2 && ["Tue 9:00", "Thu 9:00", "Fri 9:00"].map((x) => <i key={x}>{x}</i>)}
                </div>
                <h3>{s.title}</h3>
                <p>{s.description}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="fo-faq" aria-labelledby="faq-title">
        <h2 id="faq-title">{data.faqTitle}</h2>
        <dl>
          {data.faqs.map((f) => (
            <div key={f.question}>
              <dt>{f.question}</dt>
              <dd>{f.answer}</dd>
            </div>
          ))}
        </dl>
      </section>

      <Close data={data} studioUrl={studioUrl} />
    </>
  );
}
