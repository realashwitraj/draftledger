import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { StickyCta } from "@/components/StickyCta";
import { HorizonHero } from "@/components/landing/HorizonHero";
import { Manifesto } from "@/components/landing/Manifesto";
import { ChapterScroll } from "@/components/landing/ChapterScroll";
import { GroundingGraph } from "@/components/landing/GroundingGraph";
import { PersonaArc } from "@/components/landing/PersonaArc";
import { CloseBand } from "@/components/landing/CloseBand";

export default function HomePage() {
  return (
    <main id="main-content">
      <div className="scroll-progress" aria-hidden="true" />
      <SiteHeader activePath="overview" />
      <HorizonHero />
      <Manifesto />
      <ChapterScroll />
      <GroundingGraph />
      <PersonaArc />
      <CloseBand />
      <SiteFooter />
      <StickyCta />
    </main>
  );
}
