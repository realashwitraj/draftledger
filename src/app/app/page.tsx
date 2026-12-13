import type { Metadata } from "next";
import { PERSONAS } from "@/lib/personas";
import type { PersonaSlug } from "@/lib/types";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { StudioClient } from "@/components/studio/StudioClient";

export const metadata: Metadata = {
  title: "DraftLedger Studio · Open-Source Source-Grounded LinkedIn Workspace",
  description:
    "Open-source studio by Ashwit Raj. Turn links, notes, and your two-sentence take into source-grounded LinkedIn posts, PDF carousels, and PNG infographics.",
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
    <main id="main-content">
      <SiteHeader
        backHref={`/for/${initialPersona}`}
        backLabel="← Back to overview"
        studioHref="/app"
        activePath="studio"
        showStudioPrimaryCta={false}
      />
      <StudioClient initialPersona={initialPersona} />
      <SiteFooter />
    </main>
  );
}
