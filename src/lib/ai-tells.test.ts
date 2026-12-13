// Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { findAiTells } from "./ai-tells.ts";

const ids = (text: string) => findAiTells(text).map((h) => h.id);

test("flags typical AI slop", () => {
  const slop = `In today's fast-paced world, pricing is a game-changer.

Here's the thing — it's not about price, it's about trust.

Moreover, teams that delve into data unlock growth 🚀

Thoughts?`;
  const found = ids(slop);
  for (const id of [
    "stock-openers",
    "buzzwords",
    "reveal-phrases",
    "not-x-but-y",
    "filler-transitions",
    "emojis",
    "engagement-bait",
  ]) {
    assert.ok(found.includes(id), `expected ${id} in ${found.join(", ")}`);
  }
});

test("plain human post passes", () => {
  const human = `Last month we moved our starting price to the top of the pricing page.

Demo requests dropped by a third, but the ones that came in already knew the budget. Two of them signed in the first call, which had never happened before.

I expected fewer leads. I did not expect the sales calls to get this much shorter.`;
  assert.deepEqual(ids(human), []);
});

test("thresholds: two em dashes are fine, three are flagged", () => {
  assert.ok(!ids("One — two — three words here.").includes("em-dashes"));
  assert.ok(ids("A — b — c — d.").includes("em-dashes"));
});

test("sources footer is not checked", () => {
  const post = `We cut the pricing page to one plan.

Sources:
[1] Pricing study — https://a.example
[2] Survey — https://b.example
[3] Notes — https://c.example`;
  assert.deepEqual(ids(post), []);
});

test("broetry needs five short lines", () => {
  assert.ok(!ids("Short line here.\nAnother short one.\nThird.\nFour").includes("broetry"));
  assert.ok(ids("Short.\nLines.\nEverywhere now.\nNo flow.\nAt all.").includes("broetry"));
});
