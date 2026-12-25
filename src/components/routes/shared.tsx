import Link from "next/link";
import { PERSONA_LIST, type PersonaPageData } from "@/lib/personas";
import { TurnLink } from "../flight/TurnLink";
import { WaitlistForm } from "../WaitlistForm";

export interface RouteProps {
  data: PersonaPageData;
  studioUrl: string;
}

export function Actions({ studioUrl }: { studioUrl: string }) {
  return (
    <div className="say-actions">
      <Link href={studioUrl} className="btn-go">
        Open the Studio
      </Link>
      <a href="#how" className="btn-quiet">
        See how it works
      </a>
    </div>
  );
}

/** The end of every audience page: the ask, release notes by email, and the other three audiences. */
export function Close({ data, studioUrl }: RouteProps) {
  return (
    <section className="rt-close" aria-labelledby="close-title">
      <div>
        <h2 id="close-title">{data.footerCtaTitle}</h2>
        <p className="rt-lead">{data.footerCtaSubtitle}</p>
        <Link href={studioUrl} className="btn-go">
          Open the Studio
        </Link>
      </div>
      <WaitlistForm id={`usecase-${data.slug}-close`} />
      <nav aria-label="Other audiences" className="rt-also">
        <span>Also made for</span>
        {PERSONA_LIST.filter((p) => p.slug !== data.slug).map((p) => (
          <TurnLink key={p.slug} href={`/for/${p.slug}`}>
            {p.alsoTitle}
          </TurnLink>
        ))}
      </nav>
    </section>
  );
}
