import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { requestWithdrawal } from "@/lib/platform";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "technician") return NextResponse.json({ error: "เฉพาะบัญชีช่าง" }, { status: 403 });
  const body = await req.json().catch(() => ({}));
  const amount = Number(body.amount);
  if (!Number.isInteger(amount) || amount < 100)
    return NextResponse.json({ error: "ถอนขั้นต่ำ 100 บาท (จำนวนเต็ม)", field: "amount" }, { status: 400 });
  const r = await requestWithdrawal(user.id, amount);
  if (r === "no_account") return NextResponse.json({ error: "ตั้งค่าบัญชีธนาคารรับเงินก่อนถอน" }, { status: 409 });
  if (r === "insufficient") return NextResponse.json({ error: "ยอดเงินที่ถอนได้ไม่พอ", field: "amount" }, { status: 409 });
  return NextResponse.json({ ok: true });
}
