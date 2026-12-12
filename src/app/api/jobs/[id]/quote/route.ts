import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { QUOTE_REJECT_MAX, rejectQuote } from "@/lib/dispatch-db";

/** The customer turns down the admin's quote; the request goes back to the admins. */
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user || user.role !== "customer") return NextResponse.json({ error: "ไม่มีสิทธิ์" }, { status: 403 });
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const reason = typeof body.reason === "string" ? body.reason.trim() : "";
  if (reason.length > QUOTE_REJECT_MAX) return NextResponse.json({ error: "ไม่เกิน 500 ตัวอักษร" }, { status: 400 });
  if (!(await rejectQuote(id, user.id, reason))) return NextResponse.json({ error: "ราคานี้ถูกเปลี่ยนแล้ว กรุณารีเฟรช" }, { status: 409 });
  return NextResponse.json({ ok: true });
}
