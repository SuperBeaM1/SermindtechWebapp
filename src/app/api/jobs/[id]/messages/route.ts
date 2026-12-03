import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getChatAccess, listMessages, sendMessage } from "@/lib/jobs-db";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: Request, { params }: Ctx) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "กรุณาเข้าสู่ระบบ" }, { status: 401 });
  const { id } = await params;
  if (!(await getChatAccess(id, user.id))) return NextResponse.json({ error: "ไม่มีสิทธิ์" }, { status: 403 });
  const after = new URL(req.url).searchParams.get("after");
  const valid = after && !Number.isNaN(Date.parse(after)) ? after : undefined;
  return NextResponse.json({ messages: await listMessages(id, valid) });
}

export async function POST(req: Request, { params }: Ctx) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "กรุณาเข้าสู่ระบบ" }, { status: 401 });
  const { id } = await params;
  const access = await getChatAccess(id, user.id);
  if (!access) return NextResponse.json({ error: "ไม่มีสิทธิ์" }, { status: 403 });
  if (!access.canSend) return NextResponse.json({ error: "งานนี้ปิดแล้ว ส่งข้อความไม่ได้" }, { status: 409 });
  const body = await req.json().catch(() => ({}));
  const text = typeof body.body === "string" ? body.body.trim() : "";
  if (!text) return NextResponse.json({ error: "พิมพ์ข้อความก่อนส่ง" }, { status: 400 });
  if (text.length > 1000) return NextResponse.json({ error: "ข้อความยาวเกิน 1000 ตัวอักษร" }, { status: 400 });
  return NextResponse.json({ message: await sendMessage(id, user.id, text) });
}
