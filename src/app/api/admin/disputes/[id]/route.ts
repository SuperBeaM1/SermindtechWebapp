import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-guard";
import { resolveDispute } from "@/lib/platform";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const g = await requireAdmin();
  if ("error" in g) return g.error;
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  if (body.decision !== "refund" && body.decision !== "release")
    return NextResponse.json({ error: "decision ต้องเป็น refund หรือ release" }, { status: 400 });
  const note = typeof body.note === "string" ? body.note.trim().slice(0, 300) : "";
  if (!(await resolveDispute(id, body.decision === "refund", note)))
    return NextResponse.json({ error: "ข้อพิพาทนี้ถูกตัดสินไปแล้ว หรือสถานะงานเปลี่ยนไป" }, { status: 409 });
  return NextResponse.json({ ok: true });
}
