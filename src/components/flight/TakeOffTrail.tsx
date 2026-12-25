"use client";

import { useEffect, useRef } from "react";

// A dotted flight path with a small plane that moves along it as the section scrolls in.
export function TakeOffTrail() {
  const svg = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const el = svg.current;
    const path = el?.querySelector("path");
    const plane = el?.querySelector<SVGGElement>("g");
    if (!el || !path || !plane) return;
    // Tall or narrow screens zoom in on the loop, so the plane always ends up in view.
    const fit = () => {
      const close = el.clientWidth / el.clientHeight < 2.4;
      el.setAttribute("viewBox", close ? "540 0 660 420" : "0 0 1440 420");
      el.setAttribute("preserveAspectRatio", close ? "xMidYMax meet" : "xMidYMid slice");
    };
    fit();
    window.addEventListener("resize", fit);
    const length = path.getTotalLength();
    const put = (t: number) => {
      const a = path.getPointAtLength(length * t);
      const b = path.getPointAtLength(Math.max(0, length * t - 4));
      const angle = (Math.atan2(a.y - b.y, a.x - b.x) * 180) / Math.PI;
      plane.setAttribute("transform", `translate(${a.x} ${a.y}) rotate(${angle})`);
    };
    put(1);
    if (document.documentElement.dataset.motion !== "full") return () => window.removeEventListener("resize", fit);

    let raf = 0;
    let shown = 0;
    let last = 0;
    const section = el.parentElement!;
    const target = () => {
      const r = section.getBoundingClientRect();
      const room = Math.min(r.height, window.innerHeight);
      return Math.min(1, Math.max(0.02, (window.innerHeight - r.top - room * 0.25) / (room * 0.75)));
    };
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const next = shown + (target() - shown) * (1 - Math.exp(-dt * 7));
      if (Math.abs(next - shown) < 0.0004) return;
      shown = next;
      put(shown);
    };
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      if (e.isIntersecting) raf = requestAnimationFrame(loop);
    });
    io.observe(section);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, []);

  return (
    <svg ref={svg} className="trail" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <path d="M-40 330C240 400 420 330 560 220S800 60 850 170 700 330 640 210 900 60 1180 150" />
      <g transform="translate(1180 150) rotate(17)">
        <polygon points="0,0 -92,-34 -66,0 -92,34" />
        <line x2="-66" />
      </g>
    </svg>
  );
}
