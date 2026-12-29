import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { TECH_DECLINE_MAX, TECH_DECLINE_MIN, techRespond } from "@/lib/dispatch-db";

/** The technician an admin picked accepts the job, or declines it with a reason. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user || user.role !== "technician") return NextResponse.json({ error: "ไม่มีสิทธิ์" }, { status: 403 });
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const accept = body.accept === true;
  const reason = typeof body.reason === "string" ? body.reason.trim() : "";
  if (!accept && (reason.length < TECH_DECLINE_MIN || reason.length > TECH_DECLINE_MAX))
    return NextResponse.json({ error: `กรุณาบอกเหตุผล ${TECH_DECLINE_MIN}–${TECH_DECLINE_MAX} ตัวอักษร` }, { status: 400 });
  if (!(await techRespond(id, user.id, accept, reason)))
    return NextResponse.json({ error: "งานนี้เปลี่ยนสถานะแล้ว กรุณารีเฟรช" }, { status: 409 });
  return NextResponse.json({ ok: true });
}
