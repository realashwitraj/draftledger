"use client";

import { useEffect, useState } from "react";

export function StickyCta() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const signup = document.getElementById("signup");
    const update = () => {
      const scrolledPastHero = window.scrollY > 480;
      const signupRect = signup?.getBoundingClientRect();
      const signupVisible = Boolean(
        signupRect &&
          signupRect.top < window.innerHeight &&
          signupRect.bottom > 0
      );
      setVisible(scrolledPastHero && !signupVisible);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return (
    <div
      data-sticky-cta={visible || undefined}
      className={`fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 transition-transform duration-200 sm:hidden ${
        visible ? "translate-y-0" : "pointer-events-none translate-y-full"
      }`}
      aria-hidden={!visible}
    >
      <a
        href="/app"
        tabIndex={visible ? 0 : -1}
        className="btn-press flex min-h-11 w-full items-center justify-center rounded-lg bg-accent font-semibold text-accent-ink"
      >
        Open Studio →
      </a>
    </div>
  );
}
