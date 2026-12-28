import { NextResponse } from "next/server";
import { getCurrentUser, isAdmin } from "@/lib/auth";
import { setLineMute } from "@/lib/db";
import { sanitizeMute } from "@/lib/notify-kinds";

/** Saves which notification kinds stay off LINE. Web notifications are always kept. */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "กรุณาเข้าสู่ระบบ" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const mute = sanitizeMute(body.mute);
  if (!mute || (mute.includes("admin") && !isAdmin(user)))
    return NextResponse.json({ error: "ประเภทการแจ้งเตือนไม่ถูกต้อง" }, { status: 400 });
  await setLineMute(user.id, mute);
  return NextResponse.json({ ok: true, mute });
}
