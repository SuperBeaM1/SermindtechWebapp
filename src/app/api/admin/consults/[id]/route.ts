import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-guard";
import { updateConsult } from "@/lib/consult-db";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const g = await requireAdmin();
  if ("error" in g) return g.error;
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  if (body.status !== "contacted" && body.status !== "closed")
    return NextResponse.json({ error: "สถานะไม่ถูกต้อง" }, { status: 400 });
  if (!/^[0-9a-f-]{36}$/i.test(id) || !(await updateConsult(id, body.status, g.user.id)))
    return NextResponse.json({ error: "ไม่พบรายการนี้" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
