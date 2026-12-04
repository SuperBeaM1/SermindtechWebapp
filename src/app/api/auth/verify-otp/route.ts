import { NextResponse } from "next/server";
import {
  createUser,
  DuplicatePhoneError,
  findUserByEmail,
  findUserByPhone,
  recordTermsAcceptance,
  setUnverifiedEmail,
} from "@/lib/db";
import { createSession, normalizePhone } from "@/lib/auth";
import { consumeOtp } from "@/lib/otp";
import { normalizeEmail } from "@/lib/platform-shared";

const err = (message: string, status = 400) => NextResponse.json({ error: message }, { status });

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const code = typeof body.code === "string" ? body.code.trim() : "";
  if (!/^\d{6}$/.test(code)) return err("กรุณากรอกรหัส OTP 6 หลัก");

  // Email login: the code was sent to a verified email.
  if (body.email !== undefined) {
    const email = normalizeEmail(body.email);
    if (!email) return err("กรุณากรอกอีเมลให้ถูกต้อง");
    const r = await consumeOtp(`email:${email}`, code);
    if (!r.ok) return err(r.error, r.status);
    const user = await findUserByEmail(email);
    if (!user || user.closedAt || user.bannedAt) return err("ไม่พบบัญชีผู้ใช้", 404);
    await createSession(user.id);
    return NextResponse.json({ ok: true });
  }

  const phone = normalizePhone(body.phone);
  if (!phone) return err("กรุณากรอกรหัส OTP 6 หลัก");
  const r = await consumeOtp(phone, code);
  if (!r.ok) return err(r.error, r.status);
  const otp = r.otp;

  let user = await findUserByPhone(phone);
  if (otp.purpose === "register") {
    if (user) return err("เบอร์นี้ลงทะเบียนแล้ว กรุณาเข้าสู่ระบบ", 409);
    if (!otp.pending) return err("ข้อมูลการสมัครไม่ครบ กรุณาเริ่มใหม่");
    try {
      const { termsVersion, email, ...profile } = otp.pending;
      user = await createUser({ phone, ...profile });
      if (termsVersion) await recordTermsAcceptance(user.id, termsVersion);
      if (email) await setUnverifiedEmail(user.id, email);
    } catch (e) {
      if (e instanceof DuplicatePhoneError) return err("เบอร์นี้ลงทะเบียนแล้ว กรุณาเข้าสู่ระบบ", 409);
      throw e;
    }
  }
  if (!user) return err("ไม่พบบัญชีผู้ใช้", 404);

  await createSession(user.id);
  return NextResponse.json({ ok: true });
}
