import { NextResponse, type NextRequest } from "next/server";

// Gives every visitor a private workspace id (see src/lib/store.ts). Whoever holds this
// cookie can use that workspace's saved keys, so it is random, httpOnly and never shown.
export function middleware(request: NextRequest) {
  if (request.cookies.get("dl_ws")) return NextResponse.next();
  const id = crypto.randomUUID();
  request.cookies.set("dl_ws", id); // so this first request already sees it
  const response = NextResponse.next({ request: { headers: request.headers } });
  response.cookies.set("dl_ws", id, {
    httpOnly: true,
    sameSite: "lax",
    secure: request.nextUrl.protocol === "https:",
    path: "/",
    maxAge: 60 * 60 * 24 * 400,
  });
  return response;
}

// Not /api/cron: Vercel Cron must arrive without a workspace so it sweeps all of them.
export const config = { matcher: ["/app/:path*", "/api/((?!cron/).*)"] };
