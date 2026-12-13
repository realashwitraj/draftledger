import type { ReactNode } from "react";
import { TotemHome } from "@/components/totem/Totem";

// The landing hero's sky (sun by day, moon by night, clouds, horizon, the brand totem) as a
// static band for the inner pages. No scroll scrub; the CSS loops keep it alive.
export function SkyBand({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`hz-band grain ${className}`}>
      <div className="hz-sky" aria-hidden="true" />
      <div className="hz-sun" aria-hidden="true" />
      <div className="hz-moon" aria-hidden="true" />
      <div className="hz-clouds" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
      </div>
      <div className="hz-glow" aria-hidden="true" />
      <TotemHome className="tt-band" />
      <div className="hz-horizon" aria-hidden="true" />
      <div className="hz-band-content relative z-[4]">{children}</div>
    </section>
  );
}
