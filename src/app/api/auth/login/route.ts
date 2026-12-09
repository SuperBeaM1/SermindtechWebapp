import { NextResponse } from "next/server";
import { getLoginState, recordLoginFailure, resetLoginFailures } from "@/lib/db";
import { createSession, LOGIN_LOCK_MS, LOGIN_MAX_FAILS, normalizePhone, verifyPassword } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";

const err = (message: string, status = 400, field?: string) =>
  NextResponse.json({ error: message, field }, { status });

const WRONG = "เบอร์มือถือหรือรหัสผ่านไม่ถูกต้อง";

/** Phone + password. After LOGIN_MAX_FAILS wrong passwords the account is locked for LOGIN_LOCK_MS. */
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const phone = normalizePhone(body.phone);
  const password = typeof body.password === "string" ? body.password : "";
  // Count the attempt and look up the account in one round trip.
  const [limited, state] = await Promise.all([
    rateLimit(req, "login"),
    phone && password ? getLoginState(phone) : null,
  ]);
  if (limited) return limited;
  if (!phone) return err("กรุณากรอกเบอร์มือถือ 10 หลัก ขึ้นต้นด้วย 06, 08 หรือ 09", 400, "phone");
  if (!password) return err("กรุณากรอกรหัสผ่าน", 400, "password");

  if (state && state.lockedUntil > Date.now()) {
    const min = Math.ceil((state.lockedUntil - Date.now()) / 60_000);
    return err(`กรอกรหัสผ่านผิดหลายครั้ง ลองใหม่ได้ในอีก ${min} นาที หรือกด "ลืมรหัสผ่าน"`, 429);
  }

  const ok = await verifyPassword(password, state?.passwordHash);
  if (!state || !ok) {
    if (state) {
      const fails = state.failedLogins + 1;
      const locked = fails >= LOGIN_MAX_FAILS;
      await recordLoginFailure(state.user.id, locked ? 0 : fails, locked ? Date.now() + LOGIN_LOCK_MS : null);
      if (locked) return err(`กรอกรหัสผ่านผิด ${LOGIN_MAX_FAILS} ครั้ง บัญชีถูกล็อก 15 นาที หรือกด "ลืมรหัสผ่าน"`, 429);
    }
    return err(WRONG, 401);
  }

  if (state.user.closedAt) return err("บัญชีนี้ปิดแล้ว ข้อมูลจะถูกลบภายใน 90 วันหลังปิดบัญชี", 403);
  if (state.user.bannedAt) return err("บัญชีนี้ถูกระงับ กรุณาติดต่อผู้ดูแลระบบ", 403);
  if (state.failedLogins || state.lockedUntil) await resetLoginFailures(state.user.id);
  await createSession(state.user.id);
  return NextResponse.json({ ok: true });
}
