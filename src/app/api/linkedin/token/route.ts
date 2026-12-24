import { NextResponse } from "next/server";
import { fetchLinkedInMemberFromToken } from "@/lib/linkedin";
import { sweepDueScheduledDrafts } from "@/lib/scheduler";
import { mutateDb } from "@/lib/store";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { accessToken?: string };
    const token = (body.accessToken || "").trim();
    if (token.length < 12) {
      return NextResponse.json(
        { error: "Please paste a valid LinkedIn OAuth 2.0 access token." },
        { status: 400 }
      );
    }

    const connection = await fetchLinkedInMemberFromToken(token);
    await mutateDb((state) => {
      state.linkedin = connection;
    });

    await sweepDueScheduledDrafts(true);

    const { accessToken: _redacted, ...safe } = connection;
    return NextResponse.json({ linkedin: safe });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Could not verify LinkedIn access token.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
