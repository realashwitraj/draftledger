import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanInfographic, cleanSlides } from "./ai-output.ts";
import { pdfText } from "./carousel-pdf.ts";
import { assertPostLength, escapeCommentary } from "./linkedin.ts";

test("escapeCommentary escapes LinkedIn's reserved characters but keeps hashtags", () => {
  assert.equal(
    escapeCommentary("One (not five) [1] a_b * ~ <x> {y} |z| @me \\ #sales C# "),
    "One \\(not five\\) \\[1\\] a\\_b \\* \\~ \\<x\\> \\{y\\} \\|z\\| \\@me \\\\ #sales C\\# "
  );
});

test("assertPostLength allows 3,000 characters and refuses 3,001", () => {
  assert.doesNotThrow(() => assertPostLength(`${"a".repeat(3000)}\n`));
  assert.throws(() => assertPostLength("a".repeat(3001)), /3,001/);
});

test("incomplete model output becomes strings the editors can use", () => {
  const spec = cleanInfographic({ title: "T", items: [{ heading: "H", metric: 4 }, null] });
  assert.equal(spec.kicker, "");
  assert.equal(spec.items.length, 1);
  assert.equal(spec.items[0].metric, "4");
  assert.equal(spec.items[0].citationTag, "");
  assert.equal(cleanInfographic(undefined).items.length, 0);

  const [slide] = cleanSlides([{ headline: 42, kind: "nope" }]);
  assert.equal(slide.headline, "42");
  assert.equal(slide.kind, "evidence");
  assert.deepEqual(cleanSlides("nope"), []);
});

test("pdfText keeps every character inside the PDF fonts", () => {
  assert.equal(
    pdfText("₹4 → “hidden” • Zürich — naïve 🚀 ≥ Łódź हि"),
    "Rs 4 -> “hidden” • Zürich — naïve  >= ?ódz ?"
  );
});
