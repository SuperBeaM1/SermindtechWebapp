import { NextResponse } from "next/server";
import { getPasswordHash, setPasswordHash } from "@/lib/db";
import { checkPassword, getCurrentUser, hashPassword, verifyPassword } from "@/lib/auth";

const err = (message: string, status = 400, field?: string) =>
  NextResponse.json({ error: message, field }, { status });

/** Set a first password, or change it (the current one is required once set). */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return err("กรุณาเข้าสู่ระบบ", 401);
  const body = await req.json().catch(() => ({}));

  const current = await getPasswordHash(user.id);
  if (current && !(await verifyPassword(typeof body.current === "string" ? body.current : "", current)))
    return err("รหัสผ่านปัจจุบันไม่ถูกต้อง", 400, "current");
  const pwError = checkPassword(body.password);
  if (pwError) return err(pwError, 400, "password");

  await setPasswordHash(user.id, await hashPassword(body.password));
  return NextResponse.json({ ok: true });
}
