import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-guard";
import { reviewVerification } from "@/lib/platform";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const g = await requireAdmin();
  if ("error" in g) return g.error;
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const note = typeof body.note === "string" ? body.note.trim().slice(0, 300) : "";
  if (body.decision !== "approve" && body.decision !== "reject")
    return NextResponse.json({ error: "decision ต้องเป็น approve หรือ reject" }, { status: 400 });
  if (!(await reviewVerification(id, body.decision === "approve", note)))
    return NextResponse.json({ error: "คำขอนี้ถูกตรวจไปแล้ว" }, { status: 409 });
  return NextResponse.json({ ok: true });
}
