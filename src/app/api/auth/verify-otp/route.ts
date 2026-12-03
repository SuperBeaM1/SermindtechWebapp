import { NextResponse } from "next/server";
import { createUser, deleteOtp, DuplicatePhoneError, findUserByPhone, getOtp, recordTermsAcceptance, saveOtp } from "@/lib/db";
import { createSession, hashOtp, normalizePhone, OTP_MAX_ATTEMPTS, safeEqual } from "@/lib/auth";

const err = (message: string, status = 400) => NextResponse.json({ error: message }, { status });

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const phone = normalizePhone(body.phone);
  const code = typeof body.code === "string" ? body.code.trim() : "";
  if (!phone || !/^\d{6}$/.test(code)) return err("กรุณากรอกรหัส OTP 6 หลัก");

  const otp = await getOtp(phone);
  if (!otp || otp.expiresAt < Date.now()) {
    if (otp) await deleteOtp(phone);
    return err("รหัส OTP หมดอายุ กรุณาขอรหัสใหม่", 410);
  }
  if (otp.attempts >= OTP_MAX_ATTEMPTS) {
    await deleteOtp(phone);
    return err("กรอกผิดเกินจำนวนครั้งที่กำหนด กรุณาขอรหัสใหม่", 429);
  }
  if (!safeEqual(otp.codeHash, hashOtp(phone, code))) {
    await saveOtp({ ...otp, attempts: otp.attempts + 1 });
    const left = OTP_MAX_ATTEMPTS - otp.attempts - 1;
    return err(left > 0 ? `รหัสไม่ถูกต้อง เหลืออีก ${left} ครั้ง` : "กรอกผิดเกินจำนวนครั้งที่กำหนด กรุณาขอรหัสใหม่");
  }

  await deleteOtp(phone);
  let user = await findUserByPhone(phone);
  if (otp.purpose === "register") {
    if (user) return err("เบอร์นี้ลงทะเบียนแล้ว กรุณาเข้าสู่ระบบ", 409);
    if (!otp.pending) return err("ข้อมูลการสมัครไม่ครบ กรุณาเริ่มใหม่");
    try {
      const { termsVersion, ...profile } = otp.pending;
      user = await createUser({ phone, ...profile });
      if (termsVersion) await recordTermsAcceptance(user.id, termsVersion);
    } catch (e) {
      if (e instanceof DuplicatePhoneError) return err("เบอร์นี้ลงทะเบียนแล้ว กรุณาเข้าสู่ระบบ", 409);
      throw e;
    }
  }
  if (!user) return err("ไม่พบบัญชีผู้ใช้", 404);

  await createSession(user.id);
  return NextResponse.json({ ok: true });
}
