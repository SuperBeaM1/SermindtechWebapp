import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { DISPUTE_REASON_MAX, DISPUTE_REASON_MIN, openDispute, PlatformError } from "@/lib/platform";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "กรุณาเข้าสู่ระบบ" }, { status: 401 });
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const reason = typeof body.reason === "string" ? body.reason.trim() : "";
  if (reason.length < DISPUTE_REASON_MIN || reason.length > DISPUTE_REASON_MAX)
    return NextResponse.json(
      { error: `อธิบายปัญหา ${DISPUTE_REASON_MIN}–${DISPUTE_REASON_MAX} ตัวอักษร`, field: "reason" },
      { status: 400 },
    );
  try {
    await openDispute(id, user.id, reason);
  } catch (e) {
    if (e instanceof PlatformError) return NextResponse.json({ error: e.message }, { status: 409 });
    throw e;
  }
  return NextResponse.json({ ok: true });
}
