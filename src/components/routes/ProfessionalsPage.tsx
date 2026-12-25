import type { CSSProperties, ReactNode } from "react";
import { TotemCheer, TotemFigure, TotemHome } from "../totem/Totem";
import { Actions, Close, type RouteProps } from "./shared";

const at = (x: string, y: string, turn: number) => ({ "--x": x, "--y": y, "--turn": `${turn}deg` }) as CSSProperties;

// Where each scrap starts, as a distance from the middle of the screen. They all end up in the post.
const NOTES: { tone: string; place: CSSProperties; body: ReactNode }[] = [
  { tone: "yellow", place: at("-37vw", "-23svh", -7), body: "“Nobody opens page two.”" },
  { tone: "blue", place: at("36vw", "-25svh", 6), body: <><i className="pr-wave" />On the walk home</> },
  { tone: "pink", place: at("-39vw", "22svh", 5), body: "Six people nodded. None had read it." },
  { tone: "white", place: at("38vw", "20svh", -5), body: <>Put the <mark>one thing</mark> in the first line</> },
  { tone: "green", place: at("-25vw", "41svh", -3), body: "Ask: what would I say out loud?" },
  { tone: "yellow", place: at("26vw", "42svh", 8), body: "Report, p. 2. Unopened. Again." },
];

const STAGES = [
  <q key="rough">nobody reads page 2?? say the one thing FIRST</q>,
  <span key="draft">
    Nobody <s>really ever</s> reads page two. <mark>I watched six people nod along.</mark>
  </span>,
  <strong key="done">Nobody reads page two. Put the one thing that matters in the first line.</strong>,
];

// The page is a pocketful of notes: they start scattered and gather into one finished post.
export function ProfessionalsPage({ data, studioUrl }: RouteProps) {
  return (
    <>
      <section className="pr-hero">
        <TotemCheer at="90%" />
        <div className="pr-stage">
          <div className="pr-words">
            <h1>
              {data.heroTitleStart} <em>{data.heroTitleAccent}</em>
            </h1>
            <p className="rt-lead">{data.heroSubtitle}</p>
            <Actions studioUrl={studioUrl} />
          </div>
          <ul className="pr-notes" aria-hidden="true">
            {NOTES.map((n, i) => (
              <li key={i} data-tone={n.tone} style={n.place}>
                {n.body}
              </li>
            ))}
          </ul>
          <div className="pr-result">
            <h2>It was all there already.</h2>
            <div className="pr-post">
              <p>
                <span aria-hidden="true">
                  <TotemFigure tint="#fb7185" />
                </span>
                <b>You</b>
              </p>
              <p>Nobody reads page two.</p>
              <p>I watched six people nod along to a report none of them had opened.</p>
              <p>So now I put the one thing that matters in the first line, and say it the way I would out loud.</p>
            </div>
            <p className="pr-next">
              <span>Approved by you</span>
              <span>Goes out Tuesday, 9:00</span>
            </p>
          </div>
        </div>
      </section>

      <section className="pr-book" aria-labelledby="stalls-title">
        <div>
          <TotemHome className="tt-book" />
          <h2 id="stalls-title">{data.stallsTitle}</h2>
          <ul>
            {data.stalls.map((s) => (
              <li key={s.title}>
                <h3>{s.title}</h3>
                <p>{s.description}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="how" className="pr-stages" aria-labelledby="steps-title">
        <TotemCheer at="86%" />
        <div className="pr-pad">
          <h2 id="steps-title">{data.stepsTitle}</h2>
          <ol>
            {data.steps.map((s, i) => (
              <li key={s.title}>
                <div aria-hidden="true">{STAGES[i]}</div>
                <h3>{s.title}</h3>
                <p>{s.description}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="pr-faq" aria-labelledby="faq-title">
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
