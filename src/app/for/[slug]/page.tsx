import "@fontsource/figtree/800.css";
import "@fontsource/figtree/900.css";
import "../../routes.css";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PERSONAS, PERSONA_LIST } from "@/lib/personas";
import { SITE_CONFIG } from "@/lib/site-config";
import type { PersonaSlug } from "@/lib/types";
import { PersonaLandingPage } from "@/components/PersonaLandingPage";

export function generateStaticParams() {
  return PERSONA_LIST.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const data = PERSONAS[slug as PersonaSlug];
  if (!data) return {};

  return {
    title: data.metaTitle,
    description: data.metaDescription,
    alternates: {
      canonical: `${SITE_CONFIG.url}/for/${data.slug}`,
    },
    openGraph: {
      title: data.metaTitle,
      description: data.metaDescription,
      url: `${SITE_CONFIG.url}/for/${data.slug}`,
      siteName: SITE_CONFIG.name,
      images: [SITE_CONFIG.shareImage],
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: data.metaTitle,
      description: data.metaDescription,
    },
  };
}

export default async function PersonaRoutePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = PERSONAS[slug as PersonaSlug];
  if (!data) notFound();

  return <PersonaLandingPage data={data} />;
}
