import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-guard";
import { normalizePhone } from "@/lib/auth";
import { DuplicatePhoneError, findUserByPhone } from "@/lib/db";
import { createManualTechnician } from "@/lib/tech-setup";

/** Admin adds a technician account for someone who applied by phone or LINE. Returns the first-login code once. */
export async function POST(req: Request) {
  const g = await requireAdmin();
  if ("error" in g) return g.error;
  const body = await req.json().catch(() => ({}));
  const phone = normalizePhone(body.phone);
  if (!phone) return NextResponse.json({ error: "กรุณากรอกเบอร์มือถือ 10 หลัก", field: "phone" }, { status: 400 });
  if (await findUserByPhone(phone))
    return NextResponse.json({ error: "เบอร์นี้มีบัญชีอยู่แล้ว", field: "phone" }, { status: 409 });
  try {
    const r = await createManualTechnician({ phone, firstName: body.firstName, lastName: body.lastName, technician: body.technician });
    if ("errors" in r) return NextResponse.json({ error: "ข้อมูลช่างไม่ครบหรือไม่ถูกต้อง", errors: r.errors }, { status: 400 });
    return NextResponse.json({ id: r.user.id, code: r.code, expiresAt: r.expiresAt });
  } catch (e) {
    if (e instanceof DuplicatePhoneError)
      return NextResponse.json({ error: "เบอร์นี้มีบัญชีอยู่แล้ว", field: "phone" }, { status: 409 });
    throw e;
  }
}
