import Link from "next/link";
import { SITE_CONFIG } from "@/lib/site-config";
import { ThemeToggle } from "./ThemeToggle";

interface SiteHeaderProps {
  backHref?: string;
  backLabel?: string;
  studioHref?: string;
  showStudioPrimaryCta?: boolean;
  activePath?: "overview" | "founders" | "b2b-teams" | "agencies" | "professionals" | "studio";
}

export function SiteHeader({
  backHref,
  backLabel,
  studioHref = "/app",
  showStudioPrimaryCta = true,
  activePath,
}: SiteHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-background">
      <div className="mx-auto flex h-16 w-full max-w-6xl xl:max-w-[88rem] xl:px-16 items-center justify-between gap-3 px-[max(16px,env(safe-area-inset-left,0px))] sm:px-8">
        <div className="flex min-w-0 items-center gap-6">
          <Link
            aria-label="DraftLedger home"
            className="btn-press flex min-h-11 items-center gap-2.5"
            href="/"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 28 28"
              className="h-7 w-7 shrink-0"
              fill="none"
            >
              <rect
                x="1.5"
                y="1.5"
                width="25"
                height="25"
                rx="6"
                stroke="var(--accent)"
                strokeWidth="1.75"
              />
              <rect
                x="6"
                y="7"
                width="6"
                height="14"
                rx="1.5"
                fill="var(--foreground)"
              />
              <rect
                x="15"
                y="7"
                width="7"
                height="6"
                rx="1.5"
                fill="var(--accent)"
              />
              <rect
                x="15"
                y="15"
                width="7"
                height="6"
                rx="1.5"
                fill="var(--ok)"
              />
            </svg>
            <span className="font-serif text-xl font-bold tracking-tight text-foreground">
              DraftLedger
            </span>
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-6 text-sm font-medium text-muted md:flex"
          >
            <Link
              href="/"
              aria-current={activePath === "overview" ? "page" : undefined}
              className={`py-1 transition-colors hover:text-foreground ${
                activePath === "overview"
                  ? "border-b-2 border-accent text-foreground"
                  : ""
              }`}
            >
              Overview
            </Link>
            <Link
              href="/for/founders"
              aria-current={activePath === "founders" ? "page" : undefined}
              className={`py-1 transition-colors hover:text-foreground ${
                activePath === "founders"
                  ? "border-b-2 border-accent text-foreground"
                  : ""
              }`}
            >
              Founders
            </Link>
            <Link
              href="/app"
              aria-current={activePath === "studio" ? "page" : undefined}
              className={`py-1 transition-colors hover:text-foreground ${
                activePath === "studio"
                  ? "border-b-2 border-accent text-foreground"
                  : ""
              }`}
            >
              Studio
            </Link>
            <a
              href={SITE_CONFIG.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="py-1 transition-colors hover:text-foreground"
            >
              GitHub
            </a>
          </nav>
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          {backHref && backLabel && (
            <Link
              className="btn-press hidden whitespace-nowrap rounded-lg px-2.5 py-1.5 text-sm text-muted hover:bg-surface hover:text-foreground sm:inline-flex md:hidden"
              href={backHref}
            >
              {backLabel}
            </Link>
          )}
          {showStudioPrimaryCta && (
            <Link
              href={studioHref}
              className="btn-press inline-flex min-h-10 shrink-0 items-center whitespace-nowrap rounded-lg bg-accent px-3.5 text-sm font-semibold text-accent-ink sm:px-4"
            >
              Open Studio →
            </Link>
          )}
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
