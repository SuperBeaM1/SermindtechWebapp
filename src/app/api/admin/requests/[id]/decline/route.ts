import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-guard";
import { DECLINE_MAX, DECLINE_MIN, declineRequest } from "@/lib/dispatch-db";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const g = await requireAdmin();
  if ("error" in g) return g.error;
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const reason = typeof body.reason === "string" ? body.reason.trim() : "";
  if (reason.length < DECLINE_MIN || reason.length > DECLINE_MAX)
    return NextResponse.json({ error: "เหตุผล 5–500 ตัวอักษร" }, { status: 400 });
  if (!(await declineRequest(id, reason))) return NextResponse.json({ error: "สถานะงานเปลี่ยนไปแล้ว กรุณารีเฟรช" }, { status: 409 });
  return NextResponse.json({ ok: true });
}
