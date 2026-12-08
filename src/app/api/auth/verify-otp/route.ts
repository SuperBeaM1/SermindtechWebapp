import { NextResponse } from "next/server";
import {
  createUser,
  DuplicateEmailError,
  DuplicatePhoneError,
  findUserByEmail,
  recordTermsAcceptance,
  setPasswordHash,
  setVerifiedEmail,
} from "@/lib/db";
import { createSession } from "@/lib/auth";
import { consumeOtp } from "@/lib/otp";
import { normalizeEmail } from "@/lib/platform-shared";

const err = (message: string, status = 400) => NextResponse.json({ error: message }, { status });

/** Finishes sign-up: the code sent to the sign-up email proves it, then the account is created. */
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const code = typeof body.code === "string" ? body.code.trim() : "";
  if (!/^\d{6}$/.test(code)) return err("กรุณากรอกรหัส OTP 6 หลัก");
  const email = normalizeEmail(body.email);
  if (!email) return err("กรุณากรอกอีเมลให้ถูกต้อง");

  const r = await consumeOtp(`reg:${email}`, code);
  if (!r.ok) return err(r.error, r.status);
  const p = r.otp.pending;
  if (r.otp.purpose !== "register" || !p?.phone || !p.passwordHash) return err("ข้อมูลการสมัครไม่ครบ กรุณาเริ่มใหม่");
  if (await findUserByEmail(email)) return err("อีเมลนี้ถูกใช้กับบัญชีอื่นแล้ว", 409);

  try {
    const user = await createUser({
      phone: p.phone,
      firstName: p.firstName,
      lastName: p.lastName,
      role: p.role,
      technician: p.technician,
    });
    await setPasswordHash(user.id, p.passwordHash);
    await setVerifiedEmail(user.id, email);
    if (p.termsVersion) await recordTermsAcceptance(user.id, p.termsVersion);
    await createSession(user.id);
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof DuplicatePhoneError) return err("เบอร์นี้ลงทะเบียนแล้ว กรุณาเข้าสู่ระบบ", 409);
    if (e instanceof DuplicateEmailError) return err("อีเมลนี้ถูกใช้กับบัญชีอื่นแล้ว", 409);
    throw e;
  }
}
