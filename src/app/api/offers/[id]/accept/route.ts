import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { acceptOffer } from "@/lib/jobs-db";
import { DISPATCH_MODE } from "@/lib/dispatch";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user || user.role !== "customer") return NextResponse.json({ error: "ไม่มีสิทธิ์" }, { status: 403 });
  const { id } = await params;
  const ok = /^[0-9a-f-]{36}$/i.test(id) && (await acceptOffer(id, user.id));
  if (!ok)
    return NextResponse.json({ error: DISPATCH_MODE ? "ราคานี้ถูกเปลี่ยนแล้ว กรุณารีเฟรช" : "รับข้อเสนอนี้ไม่ได้ งานอาจปิดไปแล้ว" }, { status: 409 });
  return NextResponse.json({ ok: true });
}
