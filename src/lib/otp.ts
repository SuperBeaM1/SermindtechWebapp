import "server-only";
import { deleteOtp, getOtp, saveOtp, type OtpRecord } from "./db";
import { hashOtp, OTP_MAX_ATTEMPTS, safeEqual } from "./auth";

/** Checks a code against the stored OTP for `key` and deletes it when it matches. */
export async function consumeOtp(
  key: string,
  code: string,
): Promise<{ ok: true; otp: OtpRecord } | { ok: false; status: number; error: string }> {
  const otp = await getOtp(key);
  if (!otp || otp.expiresAt < Date.now()) {
    if (otp) await deleteOtp(key);
    return { ok: false, status: 410, error: "รหัส OTP หมดอายุ กรุณาขอรหัสใหม่" };
  }
  if (otp.attempts >= OTP_MAX_ATTEMPTS) {
    await deleteOtp(key);
    return { ok: false, status: 429, error: "กรอกผิดเกินจำนวนครั้งที่กำหนด กรุณาขอรหัสใหม่" };
  }
  if (!safeEqual(otp.codeHash, hashOtp(key, code))) {
    await saveOtp({ ...otp, attempts: otp.attempts + 1 });
    const left = OTP_MAX_ATTEMPTS - otp.attempts - 1;
    return {
      ok: false,
      status: 400,
      error: left > 0 ? `รหัสไม่ถูกต้อง เหลืออีก ${left} ครั้ง` : "กรอกผิดเกินจำนวนครั้งที่กำหนด กรุณาขอรหัสใหม่",
    };
  }
  await deleteOtp(key);
  return { ok: true, otp };
}
