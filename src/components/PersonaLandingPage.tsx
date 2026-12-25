import type { ComponentType } from "react";
import type { PersonaPageData } from "@/lib/personas";
import { SITE_CONFIG } from "@/lib/site-config";
import type { PersonaSlug } from "@/lib/types";
import { SiteHeader } from "./SiteHeader";
import { SiteFooter } from "./SiteFooter";
import { SmoothScroll } from "./flight/SmoothScroll";
import { AgenciesPage } from "./routes/AgenciesPage";
import { FoundersPage } from "./routes/FoundersPage";
import { ProfessionalsPage } from "./routes/ProfessionalsPage";
import { TeamsPage } from "./routes/TeamsPage";
import type { RouteProps } from "./routes/shared";

const PAGES: Record<PersonaSlug, ComponentType<RouteProps>> = {
  founders: FoundersPage,
  "b2b-teams": TeamsPage,
  agencies: AgenciesPage,
  professionals: ProfessionalsPage,
};

export function PersonaLandingPage({ data }: { data: PersonaPageData }) {
  const studioUrl = `/app?persona=${data.slug}`;
  const Page = PAGES[data.slug];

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
    <main id="main-content" className="rt" data-route={data.slug}>
      <SmoothScroll />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <SiteHeader studioHref={studioUrl} activePath={data.slug} />
      <Page data={data} studioUrl={studioUrl} />
      <SiteFooter />
    </main>
  );
}
