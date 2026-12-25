import { TotemCheer, TotemHome } from "../totem/Totem";
import { EvidenceBoard } from "./EvidenceBoard";
import { Actions, Close, type RouteProps } from "./shared";

const SIGNED = ["Product", "Marketing", "You"];

// The page is a case file: claims on one side, evidence on the other, and a sheet to sign.
export function TeamsPage({ data, studioUrl }: RouteProps) {
  return (
    <>
      <section className="te-hero" data-pin>
        <div className="te-stage">
          <div className="te-intro">
            <h1>
              {data.heroTitleStart} <em>{data.heroTitleAccent}</em>
            </h1>
            <p className="rt-lead">{data.heroSubtitle}</p>
            <Actions studioUrl={studioUrl} />
          </div>
          <div className="te-scene" data-pin>
            <div className="te-wall">
              <TotemHome className="tt-wall" />
              <EvidenceBoard />
            </div>
          </div>
        </div>
      </section>

      <section className="te-risks" aria-labelledby="stalls-title">
        <h2 id="stalls-title">{data.stallsTitle}</h2>
        <dl>
          {data.stalls.map((s) => (
            <div key={s.title}>
              <dt>{s.title}</dt>
              <dd>
                <span>{s.description}</span>
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section id="how" className="te-sheet" aria-labelledby="steps-title">
        <TotemCheer at="90%" />
        <div className="te-stand">
          <div>
            <h2 id="steps-title">{data.stepsTitle}</h2>
            <ol>
              {data.steps.map((s, i) => (
                <li key={s.title}>
                  <div>
                    <h3>{s.title}</h3>
                    <p>{s.description}</p>
                  </div>
                  <span aria-hidden="true">
                    <svg viewBox="0 0 150 50">
                      <path
                        pathLength={1}
                        d={
                          [
                            "M8 34C20 6 34 4 30 26S14 46 24 30 52 14 54 30s10 6 16-4 8 14 18 6 10-16 20-6 14 4 32-4",
                            "M6 38 22 10 32 34 46 12 54 36C62 24 72 20 70 32s14 2 20-6 6 16 18 8 20-12 34-6",
                            "M10 12C14 34 30 34 34 12 34 40 26 52 14 44S44 24 56 28s2 14 12 6 16-12 20 0 30-10 52-10",
                          ][i]
                        }
                      />
                    </svg>
                    {SIGNED[i]}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className="te-faq" aria-labelledby="faq-title">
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
