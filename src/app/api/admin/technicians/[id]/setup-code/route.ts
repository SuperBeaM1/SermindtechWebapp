import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-guard";
import { findUserById } from "@/lib/db";
import { issueSetupCode } from "@/lib/tech-setup";

/** New first-login code for a technician the admin added who has not set a password yet. */
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const g = await requireAdmin();
  if ("error" in g) return g.error;
  const { id } = await params;
  const user = await findUserById(id).catch(() => undefined);
  if (!user || user.role !== "technician") return NextResponse.json({ error: "ไม่พบช่างคนนี้" }, { status: 404 });
  if (user.hasPassword) return NextResponse.json({ error: "ช่างตั้งรหัสผ่านแล้ว ให้ใช้ลืมรหัสผ่านแทน" }, { status: 409 });
  if (user.closedAt || user.bannedAt) return NextResponse.json({ error: "บัญชีนี้ใช้งานไม่ได้" }, { status: 409 });
  return NextResponse.json(await issueSetupCode(user.id));
}
