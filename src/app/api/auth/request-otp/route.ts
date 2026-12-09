import { NextResponse } from "next/server";
import { deleteOtp, findUserByEmail, findUserByPhone, getOtp, getUnclaimedUploads, saveOtp, type OtpRecord, type Role } from "@/lib/db";
import { EMAIL_OFF, SEND_FAILED, SHOW_CODES, sendOtpEmail } from "@/lib/email";
import { normalizeEmail } from "@/lib/platform-shared";
import { sanitizeProfile, validateProfile } from "@/lib/technician";
import { TERMS_VERSION } from "@/lib/legal";
import { rateLimit } from "@/lib/rate-limit";
import { checkPassword, generateOtp, hashOtp, hashPassword, normalizePhone, OTP_RESEND_MS, OTP_TTL_MS } from "@/lib/auth";

const err = (message: string, status = 400, field?: string) =>
  NextResponse.json({ error: message, field }, { status });

/**
 * Sends a 6-digit code by email.
 * - purpose "register": proves the sign-up email; key "reg:<email>".
 * - purpose "reset": forgot password, sent to the account's verified email; key "reset:<user id>".
 */
export async function POST(req: Request) {
  const limited = await rateLimit(req, "otp");
  if (limited) return limited;
  const body = await req.json().catch(() => ({}));
  if (EMAIL_OFF)
    return err(
      body.purpose === "reset"
        ? "ระบบส่งอีเมลยังไม่พร้อม ยังกู้รหัสผ่านเองไม่ได้ กรุณาติดต่อผู้ดูแลระบบ"
        : "ระบบส่งอีเมลยังไม่พร้อม ยังสมัครสมาชิกไม่ได้ในตอนนี้ กรุณาลองใหม่ภายหลัง",
      503,
    );
  if (body.purpose === "reset") return requestReset(body.phone);
  if (body.purpose !== "register") return err("คำขอไม่ถูกต้อง");

  const phone = normalizePhone(body.phone);
  if (!phone) return err("กรุณากรอกเบอร์มือถือ 10 หลัก ขึ้นต้นด้วย 06, 08 หรือ 09", 400, "phone");
  const firstName = typeof body.firstName === "string" ? body.firstName.trim() : "";
  const lastName = typeof body.lastName === "string" ? body.lastName.trim() : "";
  const role: Role = body.role === "technician" ? "technician" : "customer";
  if (!firstName || firstName.length > 60) return err("กรุณากรอกชื่อ", 400, "firstName");
  if (!lastName || lastName.length > 60) return err("กรุณากรอกนามสกุล", 400, "lastName");
  const email = normalizeEmail(body.email);
  if (!email) return err("กรุณากรอกอีเมลให้ถูกต้อง", 400, "email");
  const pwError = checkPassword(body.password);
  if (pwError) return err(pwError, 400, "password");

  const key = `reg:${email}`;
  // Independent checks run together (one database round trip, password hashing alongside).
  const [existing, emailOwner, wait, passwordHash] = await Promise.all([
    findUserByPhone(phone),
    findUserByEmail(email),
    cooldown(key),
    hashPassword(body.password),
  ]);
  if (existing?.closedAt) return err("บัญชีนี้ปิดแล้ว ข้อมูลจะถูกลบภายใน 90 วันหลังปิดบัญชี หลังจากนั้นสมัครใหม่ด้วยเบอร์นี้ได้", 409, "phone");
  if (existing) return err("เบอร์นี้ลงทะเบียนแล้ว กรุณาเข้าสู่ระบบ", 409, "phone");
  if (emailOwner) return err("อีเมลนี้ถูกใช้กับบัญชีอื่นแล้ว", 409, "email");
  if (body.acceptTerms !== true) return err("กรุณายอมรับข้อตกลงการใช้งานและนโยบายความเป็นส่วนตัว", 400, "terms");
  if (wait) return err(`ขอรหัสใหม่ได้อีกครั้งใน ${wait} วินาที`, 429);

  const pending: NonNullable<OtpRecord["pending"]> = {
    firstName,
    lastName,
    role,
    termsVersion: TERMS_VERSION,
    email,
    phone,
    passwordHash,
  };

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

  const code = await issue(key, "register", pending);
  if (!(await sendOtpEmail(email, code, "verify"))) {
    await deleteOtp(key);
    return err(SEND_FAILED, 502, "email");
  }
  return NextResponse.json({ email, resendIn: OTP_RESEND_MS / 1000, ...(SHOW_CODES ? { devCode: code } : {}) });
}

async function requestReset(rawPhone: unknown) {
  const phone = normalizePhone(rawPhone);
  if (!phone) return err("กรุณากรอกเบอร์มือถือ 10 หลัก ขึ้นต้นด้วย 06, 08 หรือ 09", 400, "phone");
  const user = await findUserByPhone(phone);
  if (!user) return err("ยังไม่พบเบอร์นี้ในระบบ", 404, "phone");
  if (user.closedAt) return err("บัญชีนี้ปิดแล้ว", 403, "phone");
  if (user.bannedAt) return err("บัญชีนี้ถูกระงับ กรุณาติดต่อผู้ดูแลระบบ", 403, "phone");
  if (!user.email || !user.emailVerifiedAt)
    return err("บัญชีนี้ยังไม่มีอีเมลที่ยืนยันแล้ว กรุณาติดต่อผู้ดูแลระบบ", 409, "phone");

  const key = `reset:${user.id}`;
  const wait = await cooldown(key);
  if (wait) return err(`ขอรหัสใหม่ได้อีกครั้งใน ${wait} วินาที`, 429);
  const code = await issue(key, "reset_password");
  if (!(await sendOtpEmail(user.email, code, "reset"))) {
    await deleteOtp(key);
    return err(SEND_FAILED, 502);
  }
  return NextResponse.json({
    email: maskEmail(user.email),
    resendIn: OTP_RESEND_MS / 1000,
    ...(SHOW_CODES ? { devCode: code } : {}),
  });
}

/** Seconds left before another code may be sent for `key`, or 0. */
async function cooldown(key: string) {
  const prev = await getOtp(key);
  if (!prev || Date.now() - prev.sentAt >= OTP_RESEND_MS) return 0;
  return Math.ceil((OTP_RESEND_MS - (Date.now() - prev.sentAt)) / 1000);
}

async function issue(key: string, purpose: OtpRecord["purpose"], pending?: OtpRecord["pending"]) {
  const code = generateOtp();
  await saveOtp({
    phone: key,
    purpose,
    codeHash: hashOtp(key, code),
    expiresAt: Date.now() + OTP_TTL_MS,
    attempts: 0,
    sentAt: Date.now(),
    pending,
  });
  return code;
}

/** "somchai@example.com" -> "so•••••@example.com" */
function maskEmail(email: string) {
  const [name, domain] = email.split("@");
  return `${name.slice(0, 2)}${"•".repeat(Math.max(3, name.length - 2))}@${domain}`;
}
