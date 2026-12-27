import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { paymentMode } from "@/lib/payment-config";
import { PlatformError, payNext } from "@/lib/platform";

/** Simulated escrow payment. No real money moves, so it is disabled once real payments are on. */
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (paymentMode() === "live") return NextResponse.json({ error: "กรุณาชำระเงินผ่าน QR พร้อมเพย์" }, { status: 403 });
  const user = await getCurrentUser();
  if (!user || user.role !== "customer") return NextResponse.json({ error: "เฉพาะบัญชีผู้ว่าจ้าง" }, { status: 403 });
  const { id } = await params;
  let receiptNo: string;
  try {
    ({ receiptNo } = await payNext(id, user.id));
  } catch (e) {
    if (e instanceof PlatformError) return NextResponse.json({ error: e.message }, { status: 409 });
    throw e;
  }
  return NextResponse.json({ ok: true, receiptNo });
}
