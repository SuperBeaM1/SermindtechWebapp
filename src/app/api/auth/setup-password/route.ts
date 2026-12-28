import { NextResponse } from "next/server";
import { findUserByPhone, recordTermsAcceptance, setPasswordHash } from "@/lib/db";
import { checkPassword, createSession, hashPassword, normalizePhone } from "@/lib/auth";
import { consumeOtp } from "@/lib/otp";
import { TERMS_VERSION } from "@/lib/legal";
import { setupKey } from "@/lib/tech-setup";

const err = (message: string, status = 400, field?: string) => NextResponse.json({ error: message, field }, { status });

/** First sign-in of a technician the admin added: the admin's code allows a password, then signs in. */
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const phone = normalizePhone(body.phone);
  if (!phone) return err("กรุณากรอกเบอร์มือถือ 10 หลัก", 400, "phone");
  const code = typeof body.code === "string" ? body.code.trim() : "";
  if (!/^\d{6}$/.test(code)) return err("กรุณากรอกรหัส 6 หลักที่ได้จากแอดมิน", 400, "code");
  const pwError = checkPassword(body.password);
  if (pwError) return err(pwError, 400, "password");
  if (body.acceptTerms !== true) return err("กรุณายอมรับข้อตกลงการใช้งานและนโยบายความเป็นส่วนตัว", 400, "terms");

  const user = await findUserByPhone(phone);
  if (!user) return err("รหัสหมดอายุ กรุณาขอรหัสใหม่จากแอดมิน", 410, "code");
  const r = await consumeOtp(setupKey(user.id), code);
  if (!r.ok) return err(r.status === 410 ? "รหัสหมดอายุ กรุณาขอรหัสใหม่จากแอดมิน" : r.error, r.status, "code");
  if (user.closedAt || user.bannedAt) return err("บัญชีนี้ใช้งานไม่ได้", 403);

  await setPasswordHash(user.id, await hashPassword(body.password));
  await recordTermsAcceptance(user.id, TERMS_VERSION);
  await createSession(user.id);
  return NextResponse.json({ ok: true, next: user.role === "technician" ? "/apply" : "/dashboard" });
}
