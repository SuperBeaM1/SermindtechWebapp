import { NextResponse } from "next/server";
import { getCurrentUser, generateOtp, hashOtp, OTP_RESEND_MS, OTP_TTL_MS } from "@/lib/auth";
import { deleteOtp, findUserByEmail, getOtp, saveOtp } from "@/lib/db";
import { EMAIL_OFF, SEND_FAILED, SHOW_CODES, sendOtpEmail } from "@/lib/email";
import { normalizeEmail } from "@/lib/platform-shared";
import { rateLimit } from "@/lib/rate-limit";

const err = (message: string, status = 400) => NextResponse.json({ error: message, field: "email" }, { status });

// Send a code to a new email. The account keeps its current email until the code is entered.
export async function POST(req: Request) {
  const limited = await rateLimit(req, "otp");
  if (limited) return limited;
  const user = await getCurrentUser();
  if (!user) return err("กรุณาเข้าสู่ระบบ", 401);
  if (EMAIL_OFF) return err("ระบบส่งอีเมลยังไม่พร้อม เปลี่ยนอีเมลได้ภายหลัง", 503);
  const body = await req.json().catch(() => ({}));
  const email = normalizeEmail(body.email);
  if (!email) return err("รูปแบบอีเมลไม่ถูกต้อง");
  if (user.email === email && user.emailVerifiedAt) return err("อีเมลนี้ยืนยันแล้ว", 409);
  const owner = await findUserByEmail(email);
  if (owner && owner.id !== user.id) return err("อีเมลนี้ถูกใช้กับบัญชีอื่นแล้ว", 409);

  const key = `verify:${user.id}`;
  const prev = await getOtp(key);
  if (prev && Date.now() - prev.sentAt < OTP_RESEND_MS) {
    const wait = Math.ceil((OTP_RESEND_MS - (Date.now() - prev.sentAt)) / 1000);
    return err(`ขอรหัสใหม่ได้อีกครั้งใน ${wait} วินาที`, 429);
  }
  const code = generateOtp();
  await saveOtp({
    phone: key,
    purpose: "verify_email",
    codeHash: hashOtp(key, code),
    expiresAt: Date.now() + OTP_TTL_MS,
    attempts: 0,
    sentAt: Date.now(),
    pending: { email } as never,
  });
  if (!(await sendOtpEmail(email, code, "verify"))) {
    await deleteOtp(key);
    return err(SEND_FAILED, 502);
  }
  return NextResponse.json({ email, resendIn: OTP_RESEND_MS / 1000, ...(SHOW_CODES ? { devCode: code } : {}) });
}
