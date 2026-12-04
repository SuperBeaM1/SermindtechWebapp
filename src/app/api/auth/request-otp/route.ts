import { NextResponse } from "next/server";
import { findUserByEmail, findUserByPhone, getOtp, getUnclaimedUploads, saveOtp, type OtpRecord, type Role } from "@/lib/db";
import { EMAIL_LIVE, sendOtpEmail } from "@/lib/email";
import { normalizeEmail } from "@/lib/platform-shared";
import { sanitizeProfile, validateProfile } from "@/lib/technician";
import { TERMS_VERSION } from "@/lib/legal";
import { generateOtp, hashOtp, normalizePhone, OTP_MOCK, OTP_RESEND_MS, OTP_TTL_MS } from "@/lib/auth";

const err = (message: string, status = 400, field?: string) =>
  NextResponse.json({ error: message, field }, { status });

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const purpose = body.purpose === "register" ? "register" : "login";
  if (purpose === "login" && body.email !== undefined) return emailLogin(body.email);
  const phone = normalizePhone(body.phone);
  if (!phone) return err("กรุณากรอกเบอร์มือถือ 10 หลัก ขึ้นต้นด้วย 06, 08 หรือ 09", 400, "phone");

  const existing = await findUserByPhone(phone);
  let pending: OtpRecord["pending"];

  if (purpose === "register") {
    const firstName = typeof body.firstName === "string" ? body.firstName.trim() : "";
    const lastName = typeof body.lastName === "string" ? body.lastName.trim() : "";
    const role: Role = body.role === "technician" ? "technician" : "customer";
    if (!firstName || firstName.length > 60) return err("กรุณากรอกชื่อ", 400, "firstName");
    if (!lastName || lastName.length > 60) return err("กรุณากรอกนามสกุล", 400, "lastName");
    if (existing?.closedAt) return err("บัญชีนี้ปิดแล้ว ข้อมูลจะถูกลบภายใน 90 วันหลังปิดบัญชี หลังจากนั้นสมัครใหม่ด้วยเบอร์นี้ได้", 409, "phone");
    if (existing) return err("เบอร์นี้ลงทะเบียนแล้ว กรุณาเข้าสู่ระบบ", 409, "phone");
    let email: string | undefined;
    if (typeof body.email === "string" && body.email.trim()) {
      email = normalizeEmail(body.email) ?? undefined;
      if (!email) return err("รูปแบบอีเมลไม่ถูกต้อง", 400, "email");
      if (await findUserByEmail(email)) return err("อีเมลนี้ถูกใช้กับบัญชีอื่นแล้ว", 409, "email");
    }
    if (body.acceptTerms !== true) return err("กรุณายอมรับข้อตกลงการใช้งานและนโยบายความเป็นส่วนตัว", 400, "terms");
    pending = { firstName, lastName, role, termsVersion: TERMS_VERSION, ...(email ? { email } : {}) };

    if (role === "technician") {
      const profile = sanitizeProfile(body.technician);
      const errors = validateProfile(profile);
      if (Object.keys(errors).length)
        return NextResponse.json({ error: "ข้อมูลช่างไม่ครบหรือไม่ถูกต้อง", profileErrors: errors }, { status: 400 });
      // Keep only file ids that exist and are still unclaimed; store the server-side file name.
      const ids: string[] = profile.certificates.flatMap((c) => (c.fileId ? [c.fileId] : []));
      const uploads = new Map((await getUnclaimedUploads(ids)).map((u) => [u.id, u]));
      profile.certificates = profile.certificates.map(({ fileId, ...c }) => {
        const u = fileId ? uploads.get(fileId) : undefined;
        return u ? { ...c, fileId: u.id, fileName: u.name } : c;
      });
      pending.technician = profile;
    }
  } else if (!existing) {
    return err("ยังไม่พบเบอร์นี้ในระบบ กรุณาสมัครสมาชิกก่อน", 404, "phone");
  } else if (existing.closedAt) {
    return err("บัญชีนี้ปิดแล้ว ข้อมูลจะถูกลบภายใน 90 วันหลังปิดบัญชี หลังจากนั้นสมัครใหม่ด้วยเบอร์นี้ได้", 403, "phone");
  } else if (existing.bannedAt) {
    return err("บัญชีนี้ถูกระงับ กรุณาติดต่อผู้ดูแลระบบ", 403, "phone");
  }

  const prev = await getOtp(phone);
  if (prev && Date.now() - prev.sentAt < OTP_RESEND_MS) {
    const wait = Math.ceil((OTP_RESEND_MS - (Date.now() - prev.sentAt)) / 1000);
    return err(`ขอรหัสใหม่ได้อีกครั้งใน ${wait} วินาที`, 429);
  }

  const code = generateOtp();
  await saveOtp({
    phone,
    purpose,
    codeHash: hashOtp(phone, code),
    expiresAt: Date.now() + OTP_TTL_MS,
    attempts: 0,
    sentAt: Date.now(),
    pending,
  });

  // TODO: send `code` via SMS provider when OTP_MODE=sms.
  return NextResponse.json({
    phone,
    resendIn: OTP_RESEND_MS / 1000,
    ...(OTP_MOCK ? { devCode: code } : {}),
  });
}

// Log in with a verified email: the code goes to the inbox (or is shown on screen in test mode).
async function emailLogin(raw: unknown) {
  const email = normalizeEmail(raw);
  if (!email) return err("กรุณากรอกอีเมลให้ถูกต้อง", 400, "email");
  const user = await findUserByEmail(email);
  if (!user) return err("ไม่พบอีเมลนี้ในระบบ หรืออีเมลยังไม่ได้ยืนยัน ลองเข้าสู่ระบบด้วยเบอร์มือถือ", 404, "email");
  if (user.closedAt) return err("บัญชีนี้ปิดแล้ว", 403, "email");
  if (user.bannedAt) return err("บัญชีนี้ถูกระงับ กรุณาติดต่อผู้ดูแลระบบ", 403, "email");

  const key = `email:${email}`;
  const prev = await getOtp(key);
  if (prev && Date.now() - prev.sentAt < OTP_RESEND_MS) {
    const wait = Math.ceil((OTP_RESEND_MS - (Date.now() - prev.sentAt)) / 1000);
    return err(`ขอรหัสใหม่ได้อีกครั้งใน ${wait} วินาที`, 429);
  }
  const code = generateOtp();
  await saveOtp({ phone: key, purpose: "login", codeHash: hashOtp(key, code), expiresAt: Date.now() + OTP_TTL_MS, attempts: 0, sentAt: Date.now() });
  await sendOtpEmail(email, code, "login");
  return NextResponse.json({ email, resendIn: OTP_RESEND_MS / 1000, ...(EMAIL_LIVE ? {} : { devCode: code }) });
}
