import assert from "node:assert/strict";
import { test } from "node:test";
import { readPage } from "./page-text.ts";

const para = (text: string) => `<p>${text} with enough words to count as a paragraph.</p>`;

test("readPage skips a teaser card and reads the real article", () => {
  const { title, text } = readPage(
    `<title>Post</title><body><main><article>${para("Teaser")}</article>
     ${para("First point")}${para("Second point")}${para("Third point")}</main>
     <footer>${para("Footer")}</footer></body>`
  );
  assert.equal(title, "Post");
  assert.match(text, /First point[\s\S]*Third point/);
  assert.doesNotMatch(text, /Footer/);
});

test("readPage keeps to the article when it holds most of the page", () => {
  const { text } = readPage(
    `<body>${para("Related link")}<article>${para("One")}${para("Two")}${para("Three")}</article></body>`
  );
  assert.match(text, /One[\s\S]*Three/);
  assert.doesNotMatch(text, /Related link/);
});
