import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-guard";
import { setBanned } from "@/lib/platform";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const g = await requireAdmin();
  if ("error" in g) return g.error;
  const { id } = await params;
  if (id === g.user.id) return NextResponse.json({ error: "ระงับบัญชีตัวเองไม่ได้" }, { status: 400 });
  const body = await req.json().catch(() => ({}));
  if (typeof body.banned !== "boolean") return NextResponse.json({ error: "banned ต้องเป็น true/false" }, { status: 400 });
  if (!(await setBanned(id, body.banned))) return NextResponse.json({ error: "ไม่พบผู้ใช้" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
