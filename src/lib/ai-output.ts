// Models sometimes omit fields or return numbers, and the editors call string methods on all of
// them. No runtime imports, so `node --test` can load this file directly.
import type { CarouselSlide, InfographicSpec } from "./types";

const text = (value: unknown) =>
  typeof value === "string"
    ? value
    : typeof value === "number"
      ? String(value)
      : "";

const objects = (value: unknown) =>
  Array.isArray(value)
    ? value.filter((v) => v !== null && typeof v === "object")
    : [];

const SLIDE_KINDS = ["cover", "insight", "evidence", "matrix", "cta"];

export function cleanSlides(value: unknown): CarouselSlide[] {
  return objects(value).map((s, index) => ({
    index,
    kind: SLIDE_KINDS.includes(s.kind) ? s.kind : "evidence",
    kicker: text(s.kicker),
    headline: text(s.headline),
    body: text(s.body),
    metricBadge: text(s.metricBadge),
    proofQuote: text(s.proofQuote),
    citationTag: text(s.citationTag),
  }));
}

export function cleanInfographic(value: unknown): InfographicSpec {
  const spec = (value ?? {}) as Partial<InfographicSpec>;
  return {
    kicker: text(spec.kicker),
    title: text(spec.title),
    subtitle: text(spec.subtitle),
    layout: spec.layout ?? "mece-tree",
    items: objects(spec.items).map((item) => ({
      label: text(item.label),
      metric: text(item.metric),
      heading: text(item.heading),
      detail: text(item.detail),
      contrastOld: text(item.contrastOld),
      citationTag: text(item.citationTag),
    })),
    takeaway: text(spec.takeaway),
    footerLabel: text(spec.footerLabel),
  };
}
