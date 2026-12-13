import Link from "next/link";
import { SITE_CONFIG } from "@/lib/site-config";

export function SiteFooter() {
  return (
    <footer className="mx-auto w-full max-w-6xl xl:max-w-[88rem] xl:px-16 px-[max(16px,env(safe-area-inset-left,0px))] sm:px-8 border-t border-line py-8 pb-24 sm:pb-10">
      <div className="flex flex-wrap items-center justify-between gap-6">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            aria-label="DraftLedger home"
            href="/"
            className="font-serif text-lg font-bold tracking-tight text-foreground"
          >
            DraftLedger
          </Link>
          <span className="text-sm text-muted">
            Open source ({SITE_CONFIG.license}) · Built by {SITE_CONFIG.owner}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted">
          <nav aria-label="Product" className="flex flex-wrap gap-x-4 gap-y-1">
            <Link className="inline-flex min-h-11 items-center hover:text-foreground hover:underline" href="/app">
              Studio
            </Link>
            <a
              className="inline-flex min-h-11 items-center hover:text-foreground hover:underline"
              href={SITE_CONFIG.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              GitHub
            </a>
          </nav>
          <nav aria-label="Use cases" className="flex flex-wrap gap-x-4 gap-y-1">
            <Link
              className="inline-flex min-h-11 items-center hover:text-foreground hover:underline"
              href="/for/b2b-teams"
            >
              B2B teams
            </Link>
            <Link
              className="inline-flex min-h-11 items-center hover:text-foreground hover:underline"
              href="/for/agencies"
            >
              Agencies
            </Link>
            <Link
              className="inline-flex min-h-11 items-center hover:text-foreground hover:underline"
              href="/for/founders"
            >
              Founders
            </Link>
            <Link
              className="inline-flex min-h-11 items-center hover:text-foreground hover:underline"
              href="/for/professionals"
            >
              Professionals
            </Link>
          </nav>
          <nav aria-label="Legal" className="flex gap-5">
            <Link
              className="inline-flex min-h-11 items-center hover:text-foreground hover:underline"
              href="/privacy"
            >
              Privacy
            </Link>
            <Link
              className="inline-flex min-h-11 items-center hover:text-foreground hover:underline"
              href="/terms"
            >
              Terms
            </Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}
