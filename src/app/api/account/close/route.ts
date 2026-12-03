import { NextResponse } from "next/server";
import { destroySession, getCurrentUser } from "@/lib/auth";
import { closeAccount } from "@/lib/platform";

const REASONS = {
  active_jobs: "ยังมีงานที่กำลังดำเนินการ ปิดงานหรือยกเลิกให้เรียบร้อยก่อน",
  balance: "ยังมีเงินค้างในกระเป๋า หรือรอโอน ถอนเงินให้หมดและรอโอนเสร็จก่อน",
  not_found: "ไม่พบบัญชี",
} as const;

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "กรุณาเข้าสู่ระบบ" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  if (body.confirm !== "ปิดบัญชี") return NextResponse.json({ error: "พิมพ์คำว่า ปิดบัญชี เพื่อยืนยัน", field: "confirm" }, { status: 400 });
  const r = await closeAccount(user.id);
  if (r !== "ok") return NextResponse.json({ error: REASONS[r] }, { status: 409 });
  await destroySession();
  return NextResponse.json({ ok: true });
}
