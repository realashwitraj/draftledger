import assert from "node:assert/strict";
import test from "node:test";
import { gradientAt } from "./gradient.ts";

const SKY = "linear-gradient(rgb(0, 0, 0), rgb(90, 90, 90) 60%, rgb(255, 255, 255))";

test("gradientAt gives the stops themselves and mixes in between", () => {
  assert.equal(gradientAt(SKY, 0), "rgb(0, 0, 0)");
  assert.equal(gradientAt(SKY, 0.6), "rgb(90, 90, 90)");
  assert.equal(gradientAt(SKY, 1), "rgb(255, 255, 255)");
  assert.equal(gradientAt(SKY, 0.3), "rgb(45, 45, 45)");
});

test("gradientAt stays inside the gradient and ignores what is not one", () => {
  assert.equal(gradientAt(SKY, -2), "rgb(0, 0, 0)");
  assert.equal(gradientAt(SKY, 9), "rgb(255, 255, 255)");
  assert.equal(gradientAt("none", 0.5), "");
});
