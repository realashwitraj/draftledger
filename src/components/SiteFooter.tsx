import Link from "next/link";
import { PERSONA_LIST } from "@/lib/personas";
import { SITE_CONFIG } from "@/lib/site-config";

export function SiteFooter() {
  return (
    <footer className="site-foot">
      <div>
        <strong>DraftLedger</strong>
        <p>
          Write, review and publish LinkedIn posts in one place. Open source ({SITE_CONFIG.license}), built by{" "}
          {SITE_CONFIG.owner}.
        </p>
      </div>
      <nav aria-label="Footer">
        <ul>
          <li>
            <Link href="/app">Studio</Link>
          </li>
          <li>
            <Link href="/#studio">How it works</Link>
          </li>
          <li>
            <a href={SITE_CONFIG.githubUrl} target="_blank" rel="noopener noreferrer">
              GitHub
            </a>
          </li>
        </ul>
        <ul>
          {PERSONA_LIST.map((p) => (
            <li key={p.slug}>
              <Link href={`/for/${p.slug}`}>{p.slug === "b2b-teams" ? "B2B teams" : p.slug[0].toUpperCase() + p.slug.slice(1)}</Link>
            </li>
          ))}
        </ul>
        <ul>
          <li>
            <Link href="/privacy">Privacy</Link>
          </li>
          <li>
            <Link href="/terms">Terms</Link>
          </li>
        </ul>
      </nav>
    </footer>
  );
}
