import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { PHOTO_MAX_BYTES, removeTechPhoto, saveTechPhoto } from "@/lib/tech-extras";

/** Room for multipart headers around the file. */
const FORM_OVERHEAD = 64 * 1024;

async function technician() {
  const user = await getCurrentUser();
  return user && user.role === "technician" ? user : null;
}

export async function POST(req: Request) {
  const user = await technician();
  if (!user) return NextResponse.json({ error: "เฉพาะบัญชีช่าง" }, { status: 403 });
  const length = Number(req.headers.get("content-length"));
  if (length > PHOTO_MAX_BYTES + FORM_OVERHEAD) return NextResponse.json({ error: "รูปต้องไม่เกิน 2 MB" }, { status: 413 });
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "เลือกรูปก่อน" }, { status: 400 });
  const problem = await saveTechPhoto(user.id, file);
  if (problem) return NextResponse.json({ error: problem }, { status: 400 });
  return NextResponse.json({ ok: true });
}

export async function DELETE() {
  const user = await technician();
  if (!user) return NextResponse.json({ error: "เฉพาะบัญชีช่าง" }, { status: 403 });
  const problem = await removeTechPhoto(user.id);
  if (problem) return NextResponse.json({ error: problem }, { status: 409 });
  return NextResponse.json({ ok: true });
}
