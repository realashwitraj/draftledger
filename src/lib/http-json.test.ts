import { test } from "node:test";
import assert from "node:assert/strict";
import {
  extractFirstJsonObject,
  normalizeHttpUrl,
  providerHttpError,
  sanitizeApiToken,
} from "./http-json.ts";

test("extractFirstJsonObject extracts JSON inside markdown fences and ignores trailing prose", () => {
  const raw = 'Here is the draft:\n```json\n{"postText": "Hello {world}", "carouselSlides": [{"index": 0}]}\n```\nNote: {ignored}';
  const out = extractFirstJsonObject(raw);
  assert.ok(out);
  const parsed = JSON.parse(out) as { postText: string; carouselSlides: unknown[] };
  assert.equal(parsed.postText, "Hello {world}");
  assert.equal(parsed.carouselSlides.length, 1);
});

test("providerHttpError unwraps OpenRouter upstream metadata on 429", () => {
  const body = JSON.stringify({
    error: {
      message: "Provider returned error",
      code: 429,
      metadata: {
        provider_name: "Venice",
        raw: "Upstream rate limit exceeded for free model",
      },
    },
  });
  const err = providerHttpError("OpenRouter", 429, body);
  assert.match(err.message, /429/);
  assert.match(err.message, /Venice/);
  assert.match(err.message, /Upstream rate limit exceeded/);
});

test("sanitizeApiToken rejects masked bullet strings clearly", () => {
  assert.equal(sanitizeApiToken(" sk-or-v1-abc123\n", "OpenRouter"), "sk-or-v1-abc123");
  assert.throws(
    () => sanitizeApiToken("sk-o••••c123", "OpenRouter"),
    /masked bullet characters/i
  );
});

test("normalizeHttpUrl prepends https to bare domains", () => {
  assert.equal(normalizeHttpUrl("example.com/post"), "https://example.com/post");
  assert.equal(normalizeHttpUrl("https://news.ycombinator.com"), "https://news.ycombinator.com");
});
