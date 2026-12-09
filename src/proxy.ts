import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@supabase/supabase-js";

// Runs only for /admin. The page itself streams, so by the time it calls notFound() the
// status is already 200. Checking here lets non-admins get a real 404 (and signed-out users
// the login page) before rendering starts. The page keeps its own checks as well.
export const config = { matcher: ["/admin", "/admin/:path*"] };

const SECRET = process.env.SESSION_SECRET ?? "dev-only-secret-change-me";
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

function sessionUserId(raw: string | undefined) {
  const [id, exp, sig] = (raw ?? "").split(".");
  if (!id || !exp || !sig || Number(exp) < Date.now()) return null;
  const want = Buffer.from(createHmac("sha256", SECRET).update(`${id}.${exp}`).digest("base64url"));
  const got = Buffer.from(sig);
  return got.length === want.length && timingSafeEqual(got, want) ? id : null;
}

export async function proxy(req: NextRequest) {
  const id = sessionUserId(req.cookies.get("smt_session")?.value);
  if (!id) return NextResponse.redirect(new URL("/login", req.url));
  const admins = (process.env.ADMIN_PHONES ?? "").split(",").map((p) => p.trim()).filter(Boolean);
  const { data } = await db.from("app_users").select("phone").eq("id", id).maybeSingle();
  if (data?.phone && admins.includes(data.phone)) return NextResponse.next();
  // Any unknown path renders the not-found page with a 404 status.
  return NextResponse.rewrite(new URL("/_admin-not-found", req.url), { status: 404 });
}
