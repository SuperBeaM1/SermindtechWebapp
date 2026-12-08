import { NextResponse } from "next/server";
import { findUserByPhone, setPasswordHash } from "@/lib/db";
import { checkPassword, createSession, hashPassword, normalizePhone } from "@/lib/auth";
import { consumeOtp } from "@/lib/otp";

const err = (message: string, status = 400, field?: string) =>
  NextResponse.json({ error: message, field }, { status });

/** Forgot password: the code sent to the verified email allows a new password, then signs in. */
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const phone = normalizePhone(body.phone);
  if (!phone) return err("กรุณากรอกเบอร์มือถือ 10 หลัก", 400, "phone");
  const code = typeof body.code === "string" ? body.code.trim() : "";
  if (!/^\d{6}$/.test(code)) return err("กรุณากรอกรหัส OTP 6 หลัก", 400, "code");
  const pwError = checkPassword(body.password);
  if (pwError) return err(pwError, 400, "password");

  const user = await findUserByPhone(phone);
  if (!user) return err("รหัส OTP หมดอายุ กรุณาขอรหัสใหม่", 410, "code");
  const r = await consumeOtp(`reset:${user.id}`, code);
  if (!r.ok) return err(r.error, r.status, "code");
  if (user.closedAt || user.bannedAt) return err("บัญชีนี้ใช้งานไม่ได้", 403);

  await setPasswordHash(user.id, await hashPassword(body.password));
  await createSession(user.id);
  return NextResponse.json({ ok: true });
}
