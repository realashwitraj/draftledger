import type { ReactNode } from "react";
import { PaperPlane } from "./PaperPlane";

// The homepage sky as a still band for the inner pages, with Tally flying by at the bottom.
export function SkyBand({ children, plane = true }: { children: ReactNode; plane?: boolean }) {
  return (
    <section className="sky-band">
      <div className="sky-sun" aria-hidden="true" />
      <div className="sky-clouds" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </div>
      <div className="sky-content">{children}</div>
      {plane && <PaperPlane live />}
    </section>
  );
}
