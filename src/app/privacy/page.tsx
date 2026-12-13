import type { Metadata } from "next";
import { SITE_CONFIG } from "@/lib/site-config";
import { SiteHeader } from "@/components/SiteHeader";
import { SkyBand } from "@/components/landing/SkyBand";
import { SiteFooter } from "@/components/SiteFooter";

export const metadata: Metadata = {
  title: `Privacy · ${SITE_CONFIG.name}`,
  description: `How ${SITE_CONFIG.name} handles optional update emails, attached sources, and official LinkedIn API tokens.`,
};

export default function PrivacyPage() {
  return (
    <main>
      <SiteHeader backHref="/for/founders" backLabel="← Back" />
      <SkyBand>
        <div className="mx-auto w-full max-w-3xl px-[max(16px,env(safe-area-inset-left,0px))] sm:px-8 space-y-6 pb-6 pt-14 sm:pt-20">
        <p className="font-mono text-xs text-muted">Open Source · Updated {SITE_CONFIG.updated}</p>
        <h1 className="font-serif text-4xl tracking-tight sm:text-5xl">Privacy Policy</h1>
        </div>
      </SkyBand>
      <article className="mx-auto w-full max-w-3xl px-[max(16px,env(safe-area-inset-left,0px))] sm:px-8 space-y-6 pb-16 pt-10">
        <p className="text-base leading-relaxed text-muted">
          {SITE_CONFIG.name} is an open-source ({SITE_CONFIG.license}) project
          created by {SITE_CONFIG.owner}. When self-hosted, all source notes,
          drafts, and LinkedIn tokens stay in your own local environment.
        </p>
        <section className="space-y-2 border-t border-line pt-6">
          <h2 className="text-lg font-semibold">1. Release Updates &amp; Data</h2>
          <p className="text-sm leading-relaxed text-muted">
            If you optionally enter an email for release notes, it is stored
            only in the instance&apos;s local data store and never shared or
            sold. For source code or issue requests, see the{" "}
            <a
              href={SITE_CONFIG.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2 text-foreground"
            >
              GitHub repository
            </a>
            .
          </p>
        </section>
        <section className="space-y-2 border-t border-line pt-6">
          <h2 className="text-lg font-semibold">2. LinkedIn Official API</h2>
          <p className="text-sm leading-relaxed text-muted">
            {SITE_CONFIG.name} connects exclusively through LinkedIn&apos;s
            official OAuth 2.0 sign-in and Posts API. It never requests your
            LinkedIn password, scrapes session cookies, or sends automated DMs
            or comments. Nothing publishes without your explicit approval.
          </p>
        </section>
      </article>
      <SiteFooter />
    </main>
  );
}
