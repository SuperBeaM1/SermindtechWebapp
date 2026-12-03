import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { PlatformError, submitVerification } from "@/lib/platform";
import { DOC_TYPES, type DocType } from "@/lib/platform-shared";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "technician") return NextResponse.json({ error: "เฉพาะบัญชีช่าง" }, { status: 403 });
  if (user.verifiedAt) return NextResponse.json({ error: "บัญชีนี้ยืนยันตัวตนแล้ว" }, { status: 409 });
  const body = await req.json().catch(() => ({}));
  const docType = body.docType as DocType;
  if (!(docType in DOC_TYPES)) return NextResponse.json({ error: "เลือกประเภทเอกสาร", field: "docType" }, { status: 400 });
  if (typeof body.uploadId !== "string") return NextResponse.json({ error: "แนบไฟล์เอกสารก่อนส่ง", field: "file" }, { status: 400 });
  try {
    await submitVerification(user.id, body.uploadId, docType);
  } catch (e) {
    if (e instanceof PlatformError) return NextResponse.json({ error: e.message }, { status: 409 });
    throw e;
  }
  return NextResponse.json({ ok: true });
}
