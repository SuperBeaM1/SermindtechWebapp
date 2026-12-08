import { NextResponse, type NextRequest } from "next/server";

// Optimistic check only: send visitors who hold a session cookie straight to the dashboard,
// so the landing page needs no DB lookup and can be served static. The dashboard still
// validates the session and sends invalid or expired ones to /login.
// Keep in sync with SESSION_COOKIE in src/lib/auth.ts.
const SESSION_COOKIE = "smt_session";

export function proxy(request: NextRequest) {
  if (request.cookies.has(SESSION_COOKIE)) return NextResponse.redirect(new URL("/dashboard", request.url));
  return NextResponse.next();
}

export const config = { matcher: "/" };
