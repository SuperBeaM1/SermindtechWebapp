import { NextResponse } from "next/server";
import { DuplicatePhoneError, findUserByPhone, getPasswordHash, updateAccountPhone } from "@/lib/db";
import { getCurrentUser, isAdmin, normalizePhone, verifyPassword } from "@/lib/auth";

const err = (message: string, status = 400, field?: string) => NextResponse.json({ error: message, field }, { status });

/**
 * Change the login phone. Needs the current password. Admin rights follow the phone number
 * (ADMIN_PHONES), so an admin cannot move off theirs and nobody can move onto an admin number.
 */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return err("กรุณาเข้าสู่ระบบ", 401);
  const body = await req.json().catch(() => ({}));

  const phone = normalizePhone(body.phone);
  if (!phone) return err("กรุณากรอกเบอร์มือถือ 10 หลัก ขึ้นต้นด้วย 06, 08 หรือ 09", 400, "phone");
  if (phone === user.phone) return err("เป็นเบอร์เดิมของคุณอยู่แล้ว", 400, "phone");
  if (isAdmin(user)) return err("เบอร์ของแอดมินเปลี่ยนเองไม่ได้ ต้องให้ผู้ดูแลระบบแก้รายชื่อแอดมินก่อน", 403);
  if (isAdmin({ phone })) return err("ใช้เบอร์นี้ไม่ได้", 403, "phone");

  const hash = await getPasswordHash(user.id);
  if (!hash) return err("ตั้งรหัสผ่านก่อน แล้วจึงเปลี่ยนเบอร์", 400, "password");
  if (!(await verifyPassword(typeof body.password === "string" ? body.password : "", hash)))
    return err("รหัสผ่านไม่ถูกต้อง", 400, "password");

  if (await findUserByPhone(phone)) return err("เบอร์นี้มีบัญชีอยู่แล้ว", 409, "phone");
  try {
    await updateAccountPhone(user.id, phone);
  } catch (e) {
    if (e instanceof DuplicatePhoneError) return err("เบอร์นี้มีบัญชีอยู่แล้ว", 409, "phone");
    throw e;
  }
  return NextResponse.json({ ok: true });
}
