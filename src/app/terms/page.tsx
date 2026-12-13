import type { Metadata } from "next";
import { SITE_CONFIG } from "@/lib/site-config";
import { SiteHeader } from "@/components/SiteHeader";
import { SkyBand } from "@/components/landing/SkyBand";
import { SiteFooter } from "@/components/SiteFooter";

export const metadata: Metadata = {
  title: `Terms · ${SITE_CONFIG.name}`,
  description: `Open-source MIT license and terms for ${SITE_CONFIG.name}.`,
};

export default function TermsPage() {
  return (
    <main>
      <SiteHeader backHref="/for/founders" backLabel="← Back" />
      <SkyBand>
        <div className="mx-auto w-full max-w-3xl px-[max(16px,env(safe-area-inset-left,0px))] sm:px-8 space-y-6 pb-6 pt-14 sm:pt-20">
        <p className="font-mono text-xs text-muted">Open Source · Updated {SITE_CONFIG.updated}</p>
        <h1 className="font-serif text-4xl tracking-tight sm:text-5xl">
          Terms &amp; MIT License
        </h1>
        </div>
      </SkyBand>
      <article className="mx-auto w-full max-w-3xl px-[max(16px,env(safe-area-inset-left,0px))] sm:px-8 space-y-6 pb-16 pt-10">
        <p className="text-base leading-relaxed text-muted">
          {SITE_CONFIG.name} is released as free, open-source software under the{" "}
          {SITE_CONFIG.license} License by {SITE_CONFIG.owner}. You retain full
          ownership of your source material, points of view, and generated
          LinkedIn posts, carousels, and infographics.
        </p>
        <section className="space-y-2 border-t border-line pt-6">
          <h2 className="text-lg font-semibold">1. Editorial Responsibility</h2>
          <p className="text-sm leading-relaxed text-muted">
            {SITE_CONFIG.name} provides source grounding tools to help you verify
            every claim against attached references. You are responsible for
            reviewing and approving drafts before they are scheduled or
            published to LinkedIn.
          </p>
        </section>
        <section className="space-y-2 border-t border-line pt-6">
          <h2 className="text-lg font-semibold">2. Open-Source Repository</h2>
          <p className="text-sm leading-relaxed text-muted">
            Anyone is free to use, modify, fork, and self-host this project
            under the MIT License via{" "}
            <a
              href={SITE_CONFIG.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2 text-foreground"
            >
              GitHub
            </a>
            .
          </p>
        </section>
      </article>
      <SiteFooter />
    </main>
  );
}
