import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { sweepDueScheduledDraftsWithReport, type SweepResult } from "@/lib/scheduler";
import { listScheduledWorkspaces, readDb, runInWorkspace } from "@/lib/store";

export const maxDuration = 60;

// Vercel Cron (Bearer CRON_SECRET, no cookie) sweeps every workspace with scheduled posts.
// The Studio's "Run due posts now" button (has the visitor cookie) sweeps only its own.
async function handle(request: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  const isCron = Boolean(secret) && request.headers.get("authorization") === `Bearer ${secret}`;
  const fromVisitor = Boolean((await cookies()).get("dl_ws"));
  if (!isCron && !fromVisitor && secret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (fromVisitor && !isCron) {
    const db = await readDb();
    const report = await sweepDueScheduledDraftsWithReport(true);
    return NextResponse.json({ ok: true, linkedinConnected: db.linkedin.connected, ...report });
  }

  const total: SweepResult = { publishedCount: 0, failedCount: 0, errors: [] };
  for (const ws of await listScheduledWorkspaces()) {
    try {
      const r = await runInWorkspace(ws, () => sweepDueScheduledDraftsWithReport());
      total.publishedCount += r.publishedCount;
      total.failedCount += r.failedCount;
      total.errors.push(...r.errors);
    } catch (err) {
      // One broken workspace must not stop the others from publishing.
      total.failedCount++;
      total.errors.push({ draftId: `workspace:${ws.slice(0, 8)}`, error: err instanceof Error ? err.message : String(err) });
    }
  }
  return NextResponse.json({ ok: true, ...total });
}

export async function GET(request: Request) {
  return handle(request);
}

export async function POST(request: Request) {
  return handle(request);
}
