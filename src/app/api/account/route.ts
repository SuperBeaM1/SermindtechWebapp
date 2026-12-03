import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { updateAccountName } from "@/lib/db";
import { validateName } from "@/lib/platform-shared";

export async function PUT(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "กรุณาเข้าสู่ระบบ" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const errors = validateName(body.firstName, body.lastName);
  if (Object.keys(errors).length) return NextResponse.json({ error: "ข้อมูลไม่ถูกต้อง", errors }, { status: 400 });
  await updateAccountName(user.id, body.firstName.trim(), body.lastName.trim());
  return NextResponse.json({ ok: true });
}
