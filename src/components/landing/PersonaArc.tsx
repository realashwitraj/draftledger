import Link from "next/link";
import { Building2, Layers, Rocket, UserRound, type LucideIcon } from "lucide-react";
import { PERSONA_LIST } from "@/lib/personas";

const TINTS = ["var(--tint-1)", "var(--tint-2)", "var(--tint-3)", "var(--tint-4)"];
const ICONS: Record<string, LucideIcon> = {
  founders: Rocket,
  "b2b-teams": Building2,
  agencies: Layers,
  professionals: UserRound,
};

// Four guides fanned out on a curve; where the browser supports it they fan open as the section scrolls in.
export function PersonaArc() {
  return (
    <section aria-labelledby="arc-title" className="relative overflow-hidden bg-background py-24 sm:py-32">
      <div className="mx-auto w-full max-w-6xl px-[max(16px,env(safe-area-inset-left,0px))] sm:px-8 xl:max-w-[88rem] xl:px-16">
        <h2
          id="arc-title"
          className="max-w-2xl font-serif text-3xl leading-tight tracking-tight text-foreground [text-wrap:balance] sm:text-[2.75rem]"
        >
          Guides for four kinds of LinkedIn writers
        </h2>
        <p className="mt-4 max-w-xl text-base leading-relaxed text-muted">
          Each guide shows the sources that work best for that job and the
          posts they turn into.
        </p>

        <ul className="arc-list mt-14 grid gap-5 sm:grid-cols-2 md:grid-cols-4 md:gap-4 lg:gap-6">
          {PERSONA_LIST.map((p, i) => {
            const Icon = ICONS[p.slug] ?? UserRound;
            return (
            <li key={p.slug}>
              <Link
                href={`/for/${p.slug}`}
                className="arc-card flex h-full flex-col md:min-h-72 justify-between rounded-3xl border border-line p-6 text-foreground"
                style={{ background: TINTS[i % TINTS.length] }}
              >
                <span>
                  <span className="mb-8 flex items-center justify-between">
                    <span className="arc-icon grid h-11 w-11 place-items-center rounded-xl bg-background/60 text-foreground">
                      <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                    </span>
                    <span className="font-mono text-xs text-foreground/60">0{i + 1}</span>
                  </span>
                  <span className="block font-serif text-2xl leading-tight tracking-tight">
                    {p.alsoTitle}
                  </span>
                  <span className="mt-2 block text-sm leading-relaxed text-foreground/75">
                    {p.alsoSubtitle}
                  </span>
                </span>
                <span className="mt-6 text-sm font-semibold">
                  Read the guide <span className="arc-arrow" aria-hidden="true">→</span>
                </span>
              </Link>
            </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
