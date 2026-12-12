import { NextResponse } from "next/server";
import { DISPATCH_MODE } from "@/lib/dispatch";

const closed = () => NextResponse.json({ error: "แอดมินเป็นผู้จัดช่างและแจ้งราคา" }, { status: 403 });
import { getCurrentUser } from "@/lib/auth";
import { createOffer, OfferError, updateOffer, withdrawOffer } from "@/lib/jobs-db";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (DISPATCH_MODE) return closed();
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

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (DISPATCH_MODE) return closed();
  const user = await getCurrentUser();
  if (!user || user.role !== "technician") return NextResponse.json({ error: "เฉพาะบัญชีช่าง" }, { status: 403 });
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const price = Number(body.price);
  const message = typeof body.message === "string" ? body.message : "";
  if (!Number.isInteger(price) || price <= 0 || price > 10_000_000)
    return NextResponse.json({ error: "กรอกราคาเป็นจำนวนเต็ม (บาท)", field: "price" }, { status: 400 });
  if (message.length > 500) return NextResponse.json({ error: "ข้อความไม่เกิน 500 ตัวอักษร", field: "message" }, { status: 400 });
  try {
    await updateOffer(id, user.id, price, message);
  } catch (e) {
    if (e instanceof OfferError) return NextResponse.json({ error: e.message }, { status: 409 });
    throw e;
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (DISPATCH_MODE) return closed();
  const user = await getCurrentUser();
  if (!user || user.role !== "technician") return NextResponse.json({ error: "เฉพาะบัญชีช่าง" }, { status: 403 });
  const { id } = await params;
  try {
    await withdrawOffer(id, user.id);
  } catch (e) {
    if (e instanceof OfferError) return NextResponse.json({ error: e.message }, { status: 409 });
    throw e;
  }
  return NextResponse.json({ ok: true });
}
