import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { updateJobStatus } from "@/lib/jobs-db";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user || user.role !== "customer") return NextResponse.json({ error: "ไม่มีสิทธิ์" }, { status: 403 });
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const to = body.to === "completed" ? "completed" : body.to === "cancelled" ? "cancelled" : null;
  if (!to) return NextResponse.json({ error: "สถานะไม่ถูกต้อง" }, { status: 400 });
  const ok = /^[0-9a-f-]{36}$/i.test(id) && (await updateJobStatus(id, user.id, to));
  if (!ok) return NextResponse.json({ error: "เปลี่ยนสถานะไม่ได้" }, { status: 409 });
  return NextResponse.json({ ok: true });
}
