import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { wakeWhenDue } from "./wake.ts";

const jwt = (claims: object) =>
  ["{}", JSON.stringify(claims), "x"].map((s) => Buffer.from(s).toString("base64url")).join(".");
Object.assign(process.env, {
  VERCEL_DEPLOYMENT_ID: "dpl_test",
  VERCEL_REGION: "iad1",
  VERCEL_OIDC_TOKEN: jwt({ exp: Date.now() / 1000 + 3600 }),
});

const DAY = 24 * 60 * 60;
const inSeconds = (s: number) => new Date(Date.now() + s * 1000).toISOString();
let requests: Request[] = [];
let status = 201;
globalThis.fetch = async (input, init) => {
  requests.push(new Request(input, init));
  return Response.json({ messageId: "m1" }, { status });
};

beforeEach(() => {
  process.env.VERCEL = "1";
  requests = [];
  status = 201;
});

test("a scheduled post sets a wake-up just after its time, and never before it", async () => {
  await wakeWhenDue("ws-1", inSeconds(120));
  assert.equal(requests.length, 1);
  assert.match(requests[0].url, /\/topic\/due-posts$/);
  assert.deepEqual(await requests[0].json(), { ws: "ws-1" });
  const delay = Number(requests[0].headers.get("Vqs-Delay-Seconds"));
  assert.ok(delay > 120 && delay <= 122, `delay was ${delay}`);
});

test("the longest wait still leaves a day for retries, and later posts wait for the daily run", async () => {
  await wakeWhenDue("ws-1", inSeconds(6 * DAY - 5));
  const { headers } = requests[0];
  const spare = Number(headers.get("Vqs-Retention-Seconds")) - Number(headers.get("Vqs-Delay-Seconds"));
  assert.ok(spare >= DAY, `spare was ${spare}`);

  await wakeWhenDue("ws-1", inSeconds(6 * DAY + 5));
  assert.equal(requests.length, 1);
});

test("nothing is queued for an invalid date, or outside Vercel", async () => {
  await wakeWhenDue("ws-1", "not a date");
  delete process.env.VERCEL;
  await wakeWhenDue("ws-1", inSeconds(120));
  assert.equal(requests.length, 0);
});

test("a failed queue is reported, so the post is not saved as scheduled", async (t) => {
  t.mock.method(console, "error", () => {});
  status = 500;
  await assert.rejects(wakeWhenDue("ws-1", inSeconds(120)), /could not be scheduled just now/);
});
