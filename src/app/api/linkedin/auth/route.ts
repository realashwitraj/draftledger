import crypto from "node:crypto";
import { NextResponse } from "next/server";
import {
  buildLinkedInAuthUrl,
  createPendingOAuthState,
  getRequestOrigin,
  isLiveLinkedInConfigured,
} from "@/lib/linkedin";
import { sweepDueScheduledDrafts } from "@/lib/scheduler";
import { mutateDb, readDb } from "@/lib/store";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const forceSandbox = url.searchParams.get("mode") === "sandbox";
  const db = await readDb();
  const origin = getRequestOrigin(request);

  if (!forceSandbox && isLiveLinkedInConfigured(db.settings)) {
    const state = createPendingOAuthState(origin, db.settings);
    const authUrl = buildLinkedInAuthUrl(state, origin, db.settings);
    const response = NextResponse.redirect(authUrl);
    response.cookies.set("vip_li_state", state, {
      httpOnly: true,
      sameSite: "lax",
      secure: origin.startsWith("https://"),
      path: "/",
      maxAge: 600,
    });
    return response;
  }

  return NextResponse.json(
    {
      liveConfigured: isLiveLinkedInConfigured(db.settings),
      message:
        "Live LinkedIn OAuth credentials are not configured yet. Save your LinkedIn Client ID & Secret in Connections or use POST /api/linkedin/auth for Sandbox mode.",
    },
    { status: 200 }
  );
}

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      name?: string;
      headline?: string;
    };

    const name = (body.name || "Ashwit Raj").trim().slice(0, 80);
    const headline = (
      body.headline || "Builder & Founder · DraftLedger Open Source"
    )
      .trim()
      .slice(0, 120);
    const initials =
      name
        .split(/\s+/)
        .slice(0, 2)
        .map((p) => p[0]?.toUpperCase() || "")
        .join("") || "LI";

    const connection = await mutateDb((state) => {
      state.linkedin = {
        connected: true,
        mode: "sandbox",
        memberUrn: `urn:li:person:sandbox_${crypto.randomBytes(4).toString("hex")}`,
        name,
        headline,
        avatarInitials: initials,
        scopes: ["openid", "profile", "w_member_social"],
        connectedAt: new Date().toISOString(),
      };
      return state.linkedin;
    });

    await sweepDueScheduledDrafts(true);
    return NextResponse.json({ linkedin: connection });
  } catch {
    return NextResponse.json(
      { error: "Failed to connect LinkedIn sandbox session." },
      { status: 400 }
    );
  }
}
