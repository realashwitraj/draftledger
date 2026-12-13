"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { SITE_CONFIG } from "@/lib/site-config";

const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,24}$/i;

function trackPlausible(eventName: string, props?: Record<string, string>) {
  const plausible = (
    window as unknown as {
      plausible?: (e: string, o?: { props?: Record<string, string> }) => void;
    }
  ).plausible;
  plausible?.(eventName, props ? { props } : undefined);
}

function CopyShareButton({
  from,
  className = "",
}: {
  from: string;
  className?: string;
}) {
  const [state, setState] = useState<"idle" | "copied" | "error">("idle");
  const baseUrl =
    (typeof window !== "undefined"
      ? window.location.origin
      : SITE_CONFIG.url
    ).replace(/\/+$/, "");
  const shareMessage = `If you're a founder or consultant tired of AI-sounding LinkedIn posts, check out DraftLedger by Ashwit Raj — an open-source (MIT) tool that turns your topic, POV, and real sources into posts, PDF carousels, and infographics: ${baseUrl}/?ref=social-share`;

  async function onCopy() {
    try {
      await navigator.clipboard.writeText(shareMessage);
      trackPlausible("Share", { method: "copy", from });
      setState("copied");
    } catch {
      setState("error");
    }
  }

  return (
    <span>
      <button type="button" onClick={onCopy} className={className}>
        {state === "copied" ? "Copied link" : "Copy share message"}
      </button>
      {state === "error" && (
        <span role="alert" className="text-xs text-danger">
          {" "}
          Could not copy link.
        </span>
      )}
    </span>
  );
}

export function WaitlistForm({
  id,
  studioHref = "/app",
}: {
  id: string;
  studioHref?: string;
}) {
  const [status, setStatus] = useState<
    { kind: "idle"; error?: string } | { kind: "sending" } | { kind: "done" }
  >({ kind: "idle" });

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") || "").trim();
    const website = String(formData.get("website") || "");

    if (!EMAIL_RE.test(email)) {
      setStatus({
        kind: "idle",
        error: "Write an email address with an @ sign.",
      });
      return;
    }

    const params = new URLSearchParams(window.location.search);
    let source = params.get("utm_source") || params.get("ref") || "";
    if (!source && document.referrer) {
      try {
        source = new URL(document.referrer).hostname;
      } catch {
        source = "direct";
      }
    }
    if (!source) source = "direct";

    setStatus({ kind: "sending" });
    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, source, website }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        throw new Error(json.error || "Could not save your email. Try again.");
      }
      trackPlausible("Signup", { form: id, source });
      setStatus({ kind: "done" });
    } catch (err) {
      setStatus({
        kind: "idle",
        error:
          err instanceof Error
            ? err.message
            : "Could not save your email. Try again.",
      });
    }
  }

  if (status.kind === "done") {
    return (
      <div role="status" className="surface-frame border-ok p-6">
        <p className="font-serif text-2xl leading-tight text-foreground">
          Subscribed to release updates.
        </p>
        <p className="mt-1.5 text-sm text-muted">
          The full open-source Studio is ready right now, or you can copy a
          short invite link.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-line pt-4">
          <Link
            href={studioHref}
            className="btn-press inline-flex min-h-11 items-center rounded-lg bg-accent px-4 text-sm font-semibold text-accent-ink"
          >
            Open Studio →
          </Link>
          <CopyShareButton
            from={`${id}-done`}
            className="btn-press inline-flex min-h-11 cursor-pointer items-center rounded-lg border border-line bg-background px-4 text-sm font-medium text-foreground hover:border-rule"
          />
        </div>
      </div>
    );
  }

  const emailErrorId =
    status.kind === "idle" && status.error ? `${id}-error` : undefined;

  return (
    <div className="surface-frame p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-serif text-2xl leading-snug text-foreground">
          Open the Studio or self-host
        </p>
        <span className="rounded-full bg-accent-soft px-2.5 py-0.5 font-mono text-[11px] font-semibold text-accent">
          {SITE_CONFIG.license} · Open Source
        </span>
      </div>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        Built by {SITE_CONFIG.owner}. Connect Gemini, OpenAI, Claude,
        OpenRouter, or use zero-key offline synthesis with no subscriptions.
      </p>

      <div className="mt-5 flex flex-wrap gap-2.5">
        <Link
          href={studioHref}
          className="btn-press inline-flex min-h-11 flex-1 items-center justify-center whitespace-nowrap rounded-lg bg-accent px-4 text-sm font-semibold text-accent-ink"
        >
          Open Studio →
        </Link>
        <a
          href={SITE_CONFIG.githubUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-press inline-flex min-h-11 items-center justify-center rounded-lg border border-line bg-background px-4 text-sm font-medium text-foreground hover:border-rule"
        >
          View source on GitHub
        </a>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="mt-5 space-y-2.5 border-t border-line pt-4"
      >
        <label htmlFor={`${id}-email`} className="field-label">
          Email for changelog notifications
        </label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            id={`${id}-email`}
            name="email"
            type="email"
            required
            autoComplete="email"
            aria-invalid={emailErrorId ? "true" : undefined}
            aria-describedby={emailErrorId}
            placeholder="you@company.com"
            className="min-h-11 w-full rounded-lg border border-line bg-background px-3.5 text-base outline-none transition-colors focus:border-accent sm:flex-1 sm:text-sm"
          />
          <button
            type="submit"
            disabled={status.kind === "sending"}
            className="btn-press min-h-11 shrink-0 cursor-pointer rounded-lg border border-line bg-background px-4 text-sm font-semibold text-foreground hover:border-rule disabled:opacity-60"
          >
            {status.kind === "sending" ? "Saving…" : "Subscribe"}
          </button>
        </div>
        <input
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          className="absolute -left-[9999px] h-0 w-0 opacity-0"
        />
        {status.kind === "idle" && status.error && (
          <p id={emailErrorId} role="alert" className="text-sm text-danger">
            {status.error}
          </p>
        )}
        <p className="font-mono text-[11px] text-muted" role="status">
          {status.kind === "sending"
            ? "Sending subscription request…"
            : "Only release notes, zero marketing spam."}
        </p>
      </form>
    </div>
  );
}
