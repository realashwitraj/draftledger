import type { Metadata } from "next";
import { PERSONAS } from "@/lib/personas";
import type { PersonaSlug } from "@/lib/types";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { StudioClient } from "@/components/studio/StudioClient";

export const metadata: Metadata = {
  title: "DraftLedger Studio: write, review and publish LinkedIn posts",
  description:
    "Generate LinkedIn posts, carousels and infographics, review every line, then schedule or publish them, all in one place.",
};

export default async function StudioPage({
  searchParams,
}: {
  searchParams: Promise<{ persona?: string }>;
}) {
  const { persona } = await searchParams;
  const initialPersona: PersonaSlug =
    persona && persona in PERSONAS
      ? (persona as PersonaSlug)
      : "founders";

  return (
    <main id="main-content" className="studio break-words">
      <SiteHeader
        studioHref="/app"
        activePath="studio"
        showStudioPrimaryCta={false}
      />
      <StudioClient initialPersona={initialPersona} />
      <SiteFooter />
    </main>
  );
}
