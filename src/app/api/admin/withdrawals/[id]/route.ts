import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-guard";
import { processWithdrawal } from "@/lib/platform";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const g = await requireAdmin();
  if ("error" in g) return g.error;
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  if (body.status !== "paid" && body.status !== "rejected")
    return NextResponse.json({ error: "status ต้องเป็น paid หรือ rejected" }, { status: 400 });
  if (!(await processWithdrawal(id, body.status === "paid")))
    return NextResponse.json({ error: "คำขอนี้ถูกจัดการไปแล้ว" }, { status: 409 });
  return NextResponse.json({ ok: true });
}
