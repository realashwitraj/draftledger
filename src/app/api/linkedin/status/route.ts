import { NextResponse } from "next/server";
import {
  fetchLinkedInMemberFromToken,
  isLiveLinkedInConfigured,
} from "@/lib/linkedin";
import { mutateDb, readDb } from "@/lib/store";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const verify = url.searchParams.get("verify") === "1";
  const db = await readDb();

  if (verify && db.linkedin.connected && db.linkedin.mode === "linkedin-api") {
    if (!db.linkedin.accessToken) {
      return NextResponse.json(
        { error: "Stored LinkedIn access token is missing. Please reconnect." },
        { status: 400 }
      );
    }
    if (
      db.linkedin.expiresAt &&
      new Date(db.linkedin.expiresAt).getTime() <= Date.now()
    ) {
      return NextResponse.json(
        { error: "LinkedIn OAuth access token is expired. Please reconnect." },
        { status: 400 }
      );
    }
    try {
      const refreshed = await fetchLinkedInMemberFromToken(
        db.linkedin.accessToken,
        undefined,
        db.linkedin.scopes
      );
      await mutateDb((state) => {
        state.linkedin = {
          ...state.linkedin,
          ...refreshed,
          expiresAt: state.linkedin.expiresAt || refreshed.expiresAt,
        };
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "LinkedIn token check failed.";
      return NextResponse.json({ error: message }, { status: 400 });
    }
  }

  const latest = await readDb();
  const { accessToken: _redacted, ...safe } = latest.linkedin;
  return NextResponse.json({
    linkedin: safe,
    liveLinkedInConfigured: isLiveLinkedInConfigured(latest.settings),
  });
}

export async function DELETE() {
  await mutateDb((state) => {
    state.linkedin = { connected: false, mode: null };
  });
  return NextResponse.json({ linkedin: { connected: false, mode: null } });
}
