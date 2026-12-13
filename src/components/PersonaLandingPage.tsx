import Link from "next/link";
import { PERSONA_LIST, type PersonaPageData } from "@/lib/personas";
import { SITE_CONFIG } from "@/lib/site-config";
import { SiteHeader } from "./SiteHeader";
import { SiteFooter } from "./SiteFooter";
import { WaitlistForm } from "./WaitlistForm";
import { StickyCta } from "./StickyCta";
import { SkyBand } from "./landing/SkyBand";
import { ChapterScroll } from "./landing/ChapterScroll";
import { CloseBand } from "./landing/CloseBand";

function LinkedInIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`shrink-0 ${className}`}
      fill="currentColor"
      role="img"
      aria-label="LinkedIn"
      style={{ color: "#0A66C2" }}
    >
      <title>LinkedIn</title>
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
    </svg>
  );
}

export function PersonaLandingPage({ data }: { data: PersonaPageData }) {
  const otherPersonas = PERSONA_LIST.filter((p) => p.slug !== data.slug);
  const studioUrl = `/app?persona=${data.slug}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: SITE_CONFIG.name,
            item: SITE_CONFIG.url,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: data.navLabel,
            item: `${SITE_CONFIG.url}/for/${data.slug}`,
          },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: data.faqs.map((f) => ({
          "@type": "Question",
          name: f.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: f.answer,
          },
        })),
      },
    ],
  };

  return (
    <main id="main-content">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <SiteHeader
        backHref="/"
        backLabel="← Overview"
        studioHref={studioUrl}
        activePath={data.slug}
      />

      {/* Hero */}
      <SkyBand>
        <div className="mx-auto flex min-h-[calc(100svh-64px-var(--horizon-h))] w-full max-w-6xl xl:max-w-[88rem] xl:px-16 items-center px-[max(16px,env(safe-area-inset-left,0px))] py-8 sm:px-8 lg:py-10">
          <div className="grid w-full gap-10 lg:grid-cols-[1.1fr_0.95fr] lg:items-center lg:gap-14">
            <div className="hz-rise">
              <h1 className="font-serif text-[36px] leading-[1.04] tracking-[-0.03em] text-foreground [text-wrap:balance] sm:text-[48px] lg:text-[54px]">
                {data.heroTitleStart}{" "}
                <span className="text-accent">{data.heroTitleAccent}</span>
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
                {data.heroSubtitle}
              </p>
              <p className="mt-3 font-mono text-xs text-muted">
                {data.kicker} · Official LinkedIn publishing gate
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  href={studioUrl}
                  className="btn-press inline-flex min-h-12 items-center rounded-lg bg-accent px-5 text-sm font-semibold text-accent-ink"
                >
                  Open Studio for {data.navLabel} →
                </Link>
                <a
                  href="#how-it-works"
                  className="btn-press inline-flex min-h-12 items-center rounded-lg border border-line bg-surface px-4 text-sm font-medium text-foreground hover:border-rule"
                >
                  Inspect workflow steps
                </a>
              </div>
            </div>

            <div
              id="hero-signup"
              className="hz-rise min-w-0 scroll-mt-20"
              style={{ "--d": "140ms" } as React.CSSProperties}
            >
              <p className="mb-2.5 flex items-center gap-2 font-mono text-xs font-medium text-muted">
                <LinkedInIcon className="h-4 w-4" />
                <span>LinkedIn OAuth &amp; Direct Token ready</span>
              </p>
              <WaitlistForm
                id={`usecase-${data.slug}-hero`}
                studioHref={studioUrl}
              />
            </div>
          </div>
        </div>
      </SkyBand>

      {/* Why it stalls */}
      <section className="mx-auto w-full max-w-6xl xl:max-w-[88rem] xl:px-16 px-[max(16px,env(safe-area-inset-left,0px))] py-14 sm:px-8 sm:py-18">
        <div className="max-w-2xl">
          <h2 className="font-serif text-3xl leading-tight tracking-tight text-foreground sm:text-4xl">
            {data.stallsTitle}
          </h2>
        </div>
        <ul className="mt-8 grid gap-5 md:grid-cols-3">
          {data.stalls.map((item, idx) => (
            <li
              key={item.title}
              className="surface-frame flex flex-col gap-2.5 p-6"
            >
              <span className="font-serif text-4xl leading-none text-accent">0{idx + 1}</span>
              <h3 className="text-base font-semibold tracking-tight text-foreground">
                {item.title}
              </h3>
              <p className="text-sm leading-relaxed text-muted">
                {item.description}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <ChapterScroll />

      {/* Persona-specific steps */}
      <section
        id="steps"
        className="mx-auto w-full max-w-6xl xl:max-w-[88rem] xl:px-16 border-t border-line px-[max(16px,env(safe-area-inset-left,0px))] py-14 sm:px-8 sm:py-18"
      >
        <div className="max-w-2xl">
          <h2 className="font-serif text-3xl leading-tight tracking-tight text-foreground sm:text-4xl">
            {data.stepsTitle}
          </h2>
        </div>
        <ol className="mt-8 grid gap-5 md:grid-cols-3">
          {data.steps.map((step, idx) => (
            <li
              key={step.title}
              className="surface-frame flex flex-col gap-2.5 p-6"
            >
              <span className="font-mono text-xs font-semibold text-accent">
                Stage {idx + 1} of {data.steps.length}
              </span>
              <h3 className="text-lg font-semibold tracking-tight text-foreground">
                {step.title}
              </h3>
              <p className="text-sm leading-relaxed text-muted">
                {step.description}
              </p>
            </li>
          ))}
        </ol>
      </section>

      {/* Voice & account protection */}
      <section className="mx-auto w-full max-w-6xl xl:max-w-[88rem] xl:px-16 border-t border-line px-[max(16px,env(safe-area-inset-left,0px))] py-14 sm:px-8 sm:py-18">
        <div className="grid gap-6 lg:grid-cols-[1.15fr_1fr] lg:items-end lg:gap-14">
          <h2 className="font-serif text-3xl leading-tight tracking-tight text-foreground sm:text-4xl">
            Your voice rules, inspected citations, and explicit LinkedIn approval.
          </h2>
          <p className="text-base leading-relaxed text-muted">
            Your files and notes shape every line. Inspect the audit ledger
            before scheduling a single slot.
          </p>
        </div>

        <ul className="mt-8 grid gap-5 md:grid-cols-3">
          <li className="surface-frame flex flex-col justify-between gap-4 p-6">
            <div className="space-y-2.5">
              <div className="rounded-lg border border-line bg-background px-3 py-2 text-xs text-muted">
                POV: Buyers book calls when one post names their exact
                operational bottleneck.
              </div>
              <div className="rounded-lg border border-accent bg-accent-soft px-3 py-2 text-xs font-medium text-foreground">
                Post + 6-slide MECE deck synthesized in your voice
              </div>
            </div>
            <div>
              <h3 className="text-lg font-semibold tracking-tight text-foreground">
                Starts from your point of view
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-muted">
                Drafts begin from your topic and POV while applying your custom
                editorial rules without character truncation.
              </p>
            </div>
          </li>

          <li className="surface-frame flex flex-col justify-between gap-4 p-6">
            <div className="space-y-2">
              <div className="flex items-center justify-between rounded-lg border border-line bg-background px-3 py-2 text-xs">
                <span className="text-foreground">Source excerpt</span>
                <span className="font-mono font-semibold text-ok">
                  [1] Grounded
                </span>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-line bg-background px-3 py-2 text-xs">
                <span className="text-foreground">Author argument</span>
                <span className="font-mono font-semibold text-accent">
                  POV kept
                </span>
              </div>
            </div>
            <div>
              <h3 className="text-lg font-semibold tracking-tight text-foreground">
                Inspectable sentence verification
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-muted">
                Click any claim in the Studio to inspect its source passage or
                optionally attach a formatted citation block.
              </p>
            </div>
          </li>

          <li className="surface-frame flex flex-col justify-between gap-4 p-6">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between rounded-lg border border-line bg-background px-3 py-2">
                <span className="flex items-center gap-2 text-xs font-semibold text-foreground">
                  <LinkedInIcon className="h-4 w-4" />
                  LinkedIn Official API
                </span>
                <span className="font-mono text-[11px] font-semibold text-ok">
                  Verified gate
                </span>
              </div>
              <div className="rounded-lg border border-line bg-background px-3 py-2 text-xs text-muted line-through">
                Cookie scraping · Auto-DMs · Unapproved cron posts
              </div>
            </div>
            <div>
              <h3 className="text-lg font-semibold tracking-tight text-foreground">
                Official API with human approval
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-muted">
                Sign in via OAuth 2.0 or token and queue only approved posts on
                your schedule.
              </p>
            </div>
          </li>
        </ul>
      </section>

      {/* Open Questions */}
      <section className="mx-auto w-full max-w-6xl xl:max-w-[88rem] xl:px-16 border-t border-line px-[max(16px,env(safe-area-inset-left,0px))] py-14 sm:px-8 sm:py-18">
        <div className="max-w-2xl">
          <h2 className="font-serif text-3xl leading-tight tracking-tight text-foreground sm:text-4xl">
            {data.faqTitle}
          </h2>
        </div>
        <dl className="mt-8 grid gap-5 sm:grid-cols-2">
          {data.faqs.map((faq) => (
            <div key={faq.question} className="surface-frame p-6">
              <dt className="text-base font-semibold tracking-tight text-foreground">
                {faq.question}
              </dt>
              <dd className="mt-2 text-sm leading-relaxed text-muted">
                {faq.answer}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Other Personas */}
      <section className="mx-auto w-full max-w-6xl xl:max-w-[88rem] xl:px-16 border-t border-line px-[max(16px,env(safe-area-inset-left,0px))] py-14 sm:px-8 sm:py-18">
        <h2 className="font-serif text-2xl leading-tight tracking-tight text-foreground sm:text-3xl">
          Guides for other workflows
        </h2>
        <ul className="mt-6 grid gap-4 sm:grid-cols-3">
          {otherPersonas.map((p) => (
            <li key={p.slug}>
              <Link
                href={`/for/${p.slug}`}
                className="card-hover surface-frame group flex h-full flex-col justify-between gap-3 p-5"
              >
                <div>
                  <h3 className="text-base font-semibold tracking-tight text-foreground">
                    {p.alsoTitle}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted">
                    {p.alsoSubtitle}
                  </p>
                </div>
                <span className="pt-2 text-xs font-semibold text-accent group-hover:underline">
                  Open {p.navLabel} guide →
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <CloseBand
        title={data.footerCtaTitle}
        subtitle={data.footerCtaSubtitle}
        formId={`usecase-${data.slug}-footer`}
        studioHref={studioUrl}
      />

      <SiteFooter />
      <StickyCta />
    </main>
  );
}
