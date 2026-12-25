import { handleCallback } from "@vercel/queue";
import { sweepDueScheduledDraftsWithReport } from "@/lib/scheduler";
import { runInWorkspace } from "@/lib/store";

export const maxDuration = 60;

// Vercel Queues calls this when a post is due (see wakeWhenDue). On Vercel it has no public URL.
export function POST(request: Request) {
  return handleCallback<{ ws: string }>(async ({ ws }) => {
    const { failedCount } = await runInWorkspace(ws, () =>
      sweepDueScheduledDraftsWithReport()
    );
    // The reason is saved on the draft. Throwing makes the queue try again, as set in vercel.json.
    if (failedCount) throw new Error(`${failedCount} due post(s) could not be sent.`);
  })(request);
}
