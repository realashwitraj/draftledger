import { send } from "@vercel/queue";

const DAY_S = 24 * 60 * 60;

/**
 * Vercel freezes the app between requests, so a queued message wakes it when a post is due
 * (see api/cron/due). Elsewhere this does nothing. Waking twice is harmless.
 */
export async function wakeWhenDue(
  workspaceId: string,
  scheduledFor: string
): Promise<void> {
  // +1: a second late is fine, but a moment early would find nothing due.
  const delaySeconds =
    Math.max(0, Math.ceil((Date.parse(scheduledFor) - Date.now()) / 1000)) + 1;
  // A message lasts 7 days at most, one of them kept for retries. The daily cron run asks again
  // for posts further off. An invalid date also stops here.
  if (!process.env.VERCEL || !(delaySeconds <= 6 * DAY_S)) return;

  try {
    await send(
      "due-posts",
      { ws: workspaceId },
      { delaySeconds, retentionSeconds: 7 * DAY_S }
    );
  } catch (err) {
    console.error("Could not set the wake-up for a scheduled post:", err);
    throw new Error(
      "This post could not be scheduled just now. Please try again in a minute."
    );
  }
}
