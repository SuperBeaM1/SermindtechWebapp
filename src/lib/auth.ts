import "server-only";
import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { cache } from "react";
import { findUserById } from "./db";

const SECRET = process.env.SESSION_SECRET ?? "dev-only-secret-change-me";
export const SESSION_COOKIE = "smt_session";
/** Non-secret, JS-readable hint that a session exists; lets the static landing page skip to /dashboard. */
export const SIGNED_IN_HINT = "smt_in";
const SESSION_DAYS = 30;

export const OTP_TTL_MS = 5 * 60 * 1000;
export const OTP_RESEND_MS = 60 * 1000;
export const OTP_MAX_ATTEMPTS = 5;
// "mock" shows the code in the UI instead of sending an SMS. Set OTP_MODE=sms once a provider is wired up.
export const OTP_MOCK = (process.env.OTP_MODE ?? "mock") === "mock";

const sign = (value: string) => createHmac("sha256", SECRET).update(value).digest("base64url");

export function generateOtp() {
  return randomInt(0, 1_000_000).toString().padStart(6, "0");
}

export function hashOtp(phone: string, code: string) {
  return sign(`otp:${phone}:${code}`);
}

export function safeEqual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/** Thai mobile: 10 digits starting 06/08/09. Accepts spaces, dashes, +66. */
export function normalizePhone(input: unknown): string | null {
  if (typeof input !== "string") return null;
  let d = input.replace(/[\s-]/g, "");
  if (d.startsWith("+66")) d = "0" + d.slice(3);
  return /^0[689]\d{8}$/.test(d) ? d : null;
}

export async function createSession(userId: string) {
  const exp = Date.now() + SESSION_DAYS * 86_400_000;
  const payload = `${userId}.${exp}`;
  (await cookies()).set(SESSION_COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 86_400,
  });
  (await cookies()).set(SIGNED_IN_HINT, "1", {
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 86_400,
  });
}

export async function destroySession() {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
  jar.delete(SIGNED_IN_HINT);
}

/** Phones listed in ADMIN_PHONES (comma separated) can open /admin. */
export function isAdmin(user: { phone: string } | null | undefined) {
  if (!user) return false;
  const list = (process.env.ADMIN_PHONES ?? "").split(",").map((p) => p.trim()).filter(Boolean);
  return list.includes(user.phone);
}

export const getCurrentUser = cache(async () => {
  await connection(); // session expiry check reads the clock: render per request
  const raw = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!raw) return null;
  const [id, exp, sig] = raw.split(".");
  if (!id || !exp || !sig) return null;
  if (!safeEqual(sig, sign(`${id}.${exp}`)) || Number(exp) < Date.now()) return null;
  const user = await findUserById(id);
  if (!user || user.bannedAt || user.closedAt) return null;
  return user;
});
