import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createOffer, OfferError } from "@/lib/jobs-db";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "กรุณาเข้าสู่ระบบ" }, { status: 401 });
  if (user.role !== "technician") return NextResponse.json({ error: "เฉพาะบัญชีช่าง" }, { status: 403 });

  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const price = Number(body.price);
  const message = typeof body.message === "string" ? body.message : "";
  if (!Number.isInteger(price) || price <= 0 || price > 10_000_000)
    return NextResponse.json({ error: "กรอกราคาเป็นจำนวนเต็ม (บาท)", field: "price" }, { status: 400 });
  if (message.length > 500) return NextResponse.json({ error: "ข้อความไม่เกิน 500 ตัวอักษร", field: "message" }, { status: 400 });

  try {
    await createOffer(id, user.id, price, message);
  } catch (e) {
    if (e instanceof OfferError) return NextResponse.json({ error: e.message }, { status: 409 });
    throw e;
  }
  return NextResponse.json({ ok: true });
}
