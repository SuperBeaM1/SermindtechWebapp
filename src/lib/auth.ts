import "server-only";
import { createHmac, randomBytes, randomInt, scrypt, timingSafeEqual } from "node:crypto";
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

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;
export const LOGIN_MAX_FAILS = 5;
export const LOGIN_LOCK_MS = 15 * 60 * 1000;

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

/** Returns an error message, or null when the password is acceptable. Mirrored in the sign-up form. */
export function checkPassword(pw: unknown): string | null {
  if (typeof pw !== "string" || pw.length < PASSWORD_MIN) return `รหัสผ่านต้องมีอย่างน้อย ${PASSWORD_MIN} ตัวอักษร`;
  if (pw.length > PASSWORD_MAX) return `รหัสผ่านยาวได้ไม่เกิน ${PASSWORD_MAX} ตัวอักษร`;
  if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return "รหัสผ่านต้องมีทั้งตัวอักษรภาษาอังกฤษและตัวเลข";
  return null;
}

const scryptAsync = (pw: string, salt: Buffer) =>
  new Promise<Buffer>((resolve, reject) =>
    scrypt(pw, salt, 32, { N: 16384, r: 8, p: 1 }, (e, key) => (e ? reject(e) : resolve(key))),
  );

/** Stored as "scrypt$<salt>$<hash>" (base64). */
export async function hashPassword(pw: string) {
  const salt = randomBytes(16);
  const key = await scryptAsync(pw, salt);
  return ["scrypt", salt.toString("base64"), key.toString("base64")].join("$");
}

export async function verifyPassword(pw: string, stored: string | null | undefined) {
  const [kind, salt, hash] = (stored ?? "").split("$");
  if (kind !== "scrypt" || !salt || !hash) {
    await scryptAsync(pw, randomBytes(16)); // same work either way, so timing does not reveal missing accounts
    return false;
  }
  const key = await scryptAsync(pw, Buffer.from(salt, "base64"));
  const want = Buffer.from(hash, "base64");
  return key.length === want.length && timingSafeEqual(key, want);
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

/**
 * User id from a valid session cookie, without a database call. Lets a page start loading its
 * data at the same time as getCurrentUser(). Not proof the account is usable (it may be banned
 * or closed): always check getCurrentUser() before showing anything.
 */
export const getSessionUserId = cache(async () => {
  await connection(); // session expiry check reads the clock: render per request
  const raw = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!raw) return null;
  const [id, exp, sig] = raw.split(".");
  if (!id || !exp || !sig) return null;
  if (!safeEqual(sig, sign(`${id}.${exp}`)) || Number(exp) < Date.now()) return null;
  return id;
});

/** Starts `load` for the session user now; await it only after getCurrentUser() passes. */
export function preload<T>(load: (userId: string) => Promise<T>) {
  const p = getSessionUserId().then((id) => (id ? load(id) : null));
  p.catch(() => {}); // the page may redirect before awaiting it: no unhandled rejection
  return p;
}

export const getCurrentUser = cache(async () => {
  const id = await getSessionUserId();
  if (!id) return null;
  const user = await findUserById(id);
  if (!user || user.bannedAt || user.closedAt) return null;
  return user;
});
