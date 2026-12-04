import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { DuplicateEmailError, setVerifiedEmail } from "@/lib/db";
import { consumeOtp } from "@/lib/otp";

const err = (message: string, status = 400) => NextResponse.json({ error: message }, { status });

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return err("กรุณาเข้าสู่ระบบ", 401);
  const body = await req.json().catch(() => ({}));
  const code = typeof body.code === "string" ? body.code.trim() : "";
  if (!/^\d{6}$/.test(code)) return err("กรุณากรอกรหัส 6 หลัก");

  const r = await consumeOtp(`verify:${user.id}`, code);
  if (!r.ok) return err(r.error, r.status);
  const email = r.otp.pending?.email;
  if (!email) return err("ไม่พบอีเมลที่จะยืนยัน กรุณาขอรหัสใหม่");
  try {
    await setVerifiedEmail(user.id, email);
  } catch (e) {
    if (e instanceof DuplicateEmailError) return err("อีเมลนี้ถูกใช้กับบัญชีอื่นแล้ว", 409);
    throw e;
  }
  return NextResponse.json({ ok: true, email });
}
