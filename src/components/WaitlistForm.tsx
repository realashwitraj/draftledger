"use client";

import { useState, type FormEvent } from "react";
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
  const shareMessage = `DraftLedger: write, review and publish LinkedIn posts, carousels and infographics from one place. Free and open source, by Ashwit Raj: ${baseUrl}/?ref=social-share`;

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
        <span role="alert" className="text-sm text-danger">
          {" "}
          Could not copy link.
        </span>
      )}
    </span>
  );
}

export function WaitlistForm({ id }: { id: string }) {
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
      <div role="status" className="news">
        <p>You&apos;re on the list. The Studio is ready now, so there&apos;s nothing to wait for.</p>
        <CopyShareButton from={`${id}-done`} className="btn-quiet" />
      </div>
    );
  }

  const error = status.kind === "idle" ? status.error : undefined;

  return (
    <form onSubmit={handleSubmit} noValidate className="news">
      <label htmlFor={`${id}-email`}>Get release notes by email</label>
      <div>
        <input
          id={`${id}-email`}
          name="email"
          type="email"
          required
          autoComplete="email"
          aria-invalid={error ? "true" : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          placeholder="you@company.com"
        />
        <button type="submit" disabled={status.kind === "sending"}>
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
      {error && (
        <p id={`${id}-error`} role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
