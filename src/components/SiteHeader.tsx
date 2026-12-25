import Link from "next/link";
import { SITE_CONFIG } from "@/lib/site-config";
import { TotemFigure } from "./totem/Totem";
import { ThemeToggle } from "./ThemeToggle";

interface SiteHeaderProps {
  studioHref?: string;
  showStudioPrimaryCta?: boolean;
  activePath?: "overview" | "founders" | "b2b-teams" | "agencies" | "professionals" | "studio";
}

export function SiteHeader({ studioHref = "/app", showStudioPrimaryCta = true, activePath }: SiteHeaderProps) {
  const onRoute = Boolean(activePath && activePath !== "overview" && activePath !== "studio");
  return (
    <header className="site-head">
      <Link href="/" className="site-logo" aria-label="DraftLedger home" aria-current={activePath === "overview" ? "page" : undefined}>
        <span aria-hidden="true">
          <TotemFigure tint="#f59e0b" />
        </span>
        DraftLedger
      </Link>
      <nav aria-label="Primary navigation" className="site-links">
        <Link href="/#studio">How it works</Link>
        <Link href="/#routes" aria-current={onRoute ? "true" : undefined}>
          Who it&apos;s for
        </Link>
        <a href={SITE_CONFIG.githubUrl} target="_blank" rel="noopener noreferrer">
          GitHub
        </a>
        <ThemeToggle />
        {showStudioPrimaryCta && (
          <Link href={studioHref} className="site-cta">
            Open the Studio
          </Link>
        )}
      </nav>
    </header>
  );
}
