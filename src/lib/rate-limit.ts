import "server-only";
import { NextResponse } from "next/server";
import { supabase } from "./db";

/** Per-IP limits. Shared IPs (mobile carriers, campuses) are why these are not tighter. */
export const LIMITS = {
  // Anything that sends an email: sign-up code, forgot-password code, new-email code.
  otp: { max: 10, windowSec: 15 * 60 },
  login: { max: 20, windowSec: 15 * 60 },
  // Slip uploads call a paid verification service.
  slip: { max: 15, windowSec: 15 * 60 },
  // Guest consults need no account, so cap them per IP.
  consult: { max: 5, windowSec: 15 * 60 },
} as const;

function clientIp(req: Request) {
  const h = req.headers;
  return (
    h.get("x-nf-client-connection-ip") ??
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    h.get("x-real-ip") ??
    "unknown"
  );
}

/**
 * Counts this request against `bucket` for the caller's IP. Returns a 429 response when over
 * the limit, otherwise null. Fails open (logs and allows) if the counter itself errors, so a
 * database hiccup does not lock everyone out.
 */
export async function rateLimit(req: Request, bucket: keyof typeof LIMITS) {
  const { max, windowSec } = LIMITS[bucket];
  const { data, error } = await supabase.rpc("hit_rate_limit", {
    p_key: `${bucket}:${clientIp(req)}`,
    p_window_seconds: windowSec,
  });
  if (error) {
    console.error("rate limit check failed", error.message);
    return null;
  }
  if (typeof data === "number" && data > max)
    return NextResponse.json(
      { error: `มีคำขอจากเครือข่ายนี้มากเกินไป กรุณาลองใหม่ในอีก ${Math.round(windowSec / 60)} นาที` },
      { status: 429 },
    );
  return null;
}
