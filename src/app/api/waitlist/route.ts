import { NextResponse } from "next/server";
import { makeId, mutateDb, readDb } from "@/lib/store";

const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,24}$/i;

export async function GET() {
  const db = await readDb();
  return NextResponse.json({ count: db.waitlist.length });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      email?: string;
      source?: string;
      website?: string;
    };

    // Honeypot check: silently succeed without storing bot submissions
    if (typeof body.website === "string" && body.website.trim().length > 0) {
      return NextResponse.json({ ok: true });
    }

    const email = (body.email || "").trim().toLowerCase();
    if (!EMAIL_RE.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    const source = (body.source || "direct").trim().slice(0, 120) || "direct";

    const result = await mutateDb((state) => {
      const existing = state.waitlist.find((entry) => entry.email === email);
      if (existing) {
        return { alreadyRegistered: true, count: state.waitlist.length };
      }
      state.waitlist.push({
        id: makeId("wl"),
        email,
        source,
        createdAt: new Date().toISOString(),
      });
      return { alreadyRegistered: false, count: state.waitlist.length };
    });

    return NextResponse.json({ ok: true, ...result }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }
}
