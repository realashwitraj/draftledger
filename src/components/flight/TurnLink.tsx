"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ComponentProps, MouseEvent } from "react";

const GIVE_UP_MS = 1200; // on a slow network the page then simply appears

/** A link to an audience page that turns into it: a boarding pass grows into the page, any other link brings it up like a sheet. */
export function TurnLink({ href, ...rest }: Omit<ComponentProps<typeof Link>, "href" | "onClick"> & { href: string }) {
  const router = useRouter();

  const turn = (e: MouseEvent<HTMLAnchorElement>) => {
    const root = document.documentElement;
    if (!document.startViewTransition || root.dataset.motion !== "full" || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    const link = e.currentTarget;
    const isPass = link.classList.contains("pass");
    root.dataset.turning = isPass ? "pass" : "sheet";
    if (isPass) link.style.setProperty("view-transition-name", "page");

    const arrived = () =>
      new Promise<void>((ready) => {
        const stop = () => {
          watch.disconnect();
          window.clearTimeout(late);
          ready();
        };
        const watch = new MutationObserver(() => {
          if (document.querySelector(`.rt[data-route="${href.split("/").pop()}"]`)) stop();
        });
        const late = window.setTimeout(stop, GIVE_UP_MS);
        watch.observe(document.body, { childList: true, subtree: true });
        router.push(href);
      });

    document.startViewTransition(arrived).finished.finally(() => {
      delete root.dataset.turning;
      link.style.removeProperty("view-transition-name");
    });
  };

  return <Link href={href} onClick={turn} {...rest} />;
}
