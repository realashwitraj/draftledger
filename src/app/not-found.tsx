import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { PaperPlane } from "@/components/flight/PaperPlane";
import { SkyBand } from "@/components/flight/SkyBand";

export const metadata: Metadata = { title: "Page not found · DraftLedger" };

export default function NotFound() {
  return (
    <main id="main-content">
      <SiteHeader />
      <SkyBand plane={false}>
        <div className="inner-hero">
          <div>
            <h1 className="flight-title">
              This page <em>flew off.</em>
            </h1>
            <p>The address may be mistyped, or the page has moved.</p>
            <div className="say-actions">
              <Link href="/" className="btn-go">
                Back to the overview
              </Link>
              <Link href="/app" className="btn-quiet">
                Open the Studio
              </Link>
            </div>
          </div>
          <PaperPlane live />
        </div>
      </SkyBand>
      <SiteFooter />
    </main>
  );
}
