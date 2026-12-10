import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-guard";
import { decideSlip } from "@/lib/payments";
import { PlatformError } from "@/lib/platform";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const g = await requireAdmin();
  if ("error" in g) return g.error;
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const note = typeof body.note === "string" ? body.note.trim().slice(0, 300) : "";
  if (body.decision !== "approve" && body.decision !== "reject")
    return NextResponse.json({ error: "decision ต้องเป็น approve หรือ reject" }, { status: 400 });
  try {
    if ((await decideSlip(id, body.decision === "approve", note)) === "not_found")
      return NextResponse.json({ error: "สลิปนี้ถูกตรวจไปแล้ว" }, { status: 409 });
  } catch (e) {
    if (e instanceof PlatformError) return NextResponse.json({ error: e.message }, { status: 409 });
    throw e;
  }
  return NextResponse.json({ ok: true });
}
