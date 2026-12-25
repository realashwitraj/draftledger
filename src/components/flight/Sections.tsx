import type { CSSProperties } from "react";
import Link from "next/link";
import { PERSONA_LIST } from "@/lib/personas";
import { SITE_CONFIG } from "@/lib/site-config";
import type { PersonaSlug } from "@/lib/types";
import { WaitlistForm } from "../WaitlistForm";
import { TakeOffTrail } from "./TakeOffTrail";
import { TurnLink } from "./TurnLink";

const STATEMENT =
  "No more copying between a chat window, a document, a design tool and a scheduler. Write it, check it and publish it from one place.";

// One sentence, lit word by word as it scrolls through.
export function OnePlace() {
  const words = STATEMENT.split(" ");
  return (
    <section className="oneplace">
      <p style={{ "--n": words.length } as CSSProperties}>
        {words.map((w, i) => (
          <span key={i} style={{ "--i": i } as CSSProperties}>
            {w}{" "}
          </span>
        ))}
      </p>
    </section>
  );
}

const ROUTES: Record<PersonaSlug, { from: string; line: string }> = {
  founders: { from: "Opinions and client calls", line: "Stay visible every week without giving up your evenings." },
  "b2b-teams": { from: "Shared research", line: "One studio, from shared research to approved post." },
  agencies: { from: "Each client's own story", line: "Write, review and schedule client posts in one queue." },
  professionals: { from: "What you notice at work", line: "Share what you know, in words you would really use." },
};

export function Routes() {
  return (
    <section id="routes" className="routes" aria-labelledby="routes-title">
      <h2 id="routes-title" className="flight-title">
        Pick your <em>route.</em>
      </h2>
      <ul className="routes-fan">
        {PERSONA_LIST.map((p) => (
          <li key={p.slug}>
            <TurnLink href={`/for/${p.slug}`} className="pass" data-route={p.slug}>
              <div>
                <h3>{p.alsoTitle}</h3>
                <dl>
                  <div>
                    <dt>From</dt>
                    <dd>{ROUTES[p.slug].from}</dd>
                  </div>
                  <div>
                    <dt>To</dt>
                    <dd>Your LinkedIn feed</dd>
                  </div>
                </dl>
              </div>
              <div>
                <p>{ROUTES[p.slug].line}</p>
                <i aria-hidden="true" />
              </div>
            </TurnLink>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function OwnIt() {
  return (
    <section className="ownit" aria-labelledby="ownit-title">
      <h2 id="ownit-title" className="flight-title">
        Free to use, <em>yours</em> to run.
      </h2>
      <ul>
        <li>
          <h3>Open source</h3>
          <p>
            The whole studio is on{" "}
            <a href={SITE_CONFIG.githubUrl} target="_blank" rel="noopener noreferrer">
              GitHub
            </a>{" "}
            under the {SITE_CONFIG.license} license. Use it here or run your own copy.
          </p>
        </li>
        <li>
          <h3>Any AI, or none</h3>
          <p>Bring your own Gemini, OpenAI, Claude or OpenRouter key. With no key, the built-in writer still drafts for you.</p>
        </li>
        <li>
          <h3>Nothing posts itself</h3>
          <p>You approve every post before it goes out. No auto-messages, no scraping, no browser tricks.</p>
        </li>
      </ul>
    </section>
  );
}

export function TakeOff() {
  return (
    <section id="signup" className="takeoff" aria-labelledby="takeoff-title">
      <h2 id="takeoff-title" className="flight-title">
        Ready for <em>take-off?</em>
      </h2>
      <Link href="/app" className="btn-go">
        Open the Studio
      </Link>
      <WaitlistForm id="home-close" />
      <TakeOffTrail />
    </section>
  );
}
