import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  consumePendingOAuthState,
  exchangeLinkedInCode,
  getLinkedInRedirectUri,
  getRequestOrigin,
} from "@/lib/linkedin";
import { sweepDueScheduledDrafts } from "@/lib/scheduler";
import { mutateDb, readDb, usesHostedStore } from "@/lib/store";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const error = url.searchParams.get("error");
  const errorDescription = url.searchParams.get("error_description");
  const fallbackOrigin = getRequestOrigin(request);

  if (error) {
    const detail = errorDescription ? `${error}: ${errorDescription}` : error;
    return NextResponse.redirect(
      `${fallbackOrigin}/app?linkedin_error=${encodeURIComponent(detail)}`
    );
  }

  const cookieStore = await cookies();
  const cookieState = cookieStore.get("vip_li_state")?.value;
  const pendingState = state ? consumePendingOAuthState(state) : null;
  const targetOrigin = pendingState?.origin || fallbackOrigin;

  const stateValid = Boolean(
    code &&
      state &&
      ((cookieState && state === cookieState) ||
        // Hosted visitors share one server, so only the browser that started the sign-in may finish it.
        (!usesHostedStore && Boolean(pendingState)))
  );

  if (!stateValid || !code) {
    return NextResponse.redirect(
      `${targetOrigin}/app?linkedin_error=invalid_oauth_state`
    );
  }

  try {
    const db = await readDb();
    const redirectUri =
      pendingState?.redirectUri ||
      getLinkedInRedirectUri(targetOrigin, db.settings);
    const connection = await exchangeLinkedInCode(
      code,
      redirectUri,
      db.settings
    );
    await mutateDb((draftDb) => {
      draftDb.linkedin = connection;
    });
    await sweepDueScheduledDrafts(true);
    const res = NextResponse.redirect(`${targetOrigin}/app?linkedin=connected`);
    res.cookies.delete("vip_li_state");
    return res;
  } catch (err) {
    const msg = err instanceof Error ? err.message : "oauth_failed";
    return NextResponse.redirect(
      `${targetOrigin}/app?linkedin_error=${encodeURIComponent(msg)}`
    );
  }
}
