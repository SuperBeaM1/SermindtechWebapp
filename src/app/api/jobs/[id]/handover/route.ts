import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { addHandoverPhotos } from "@/lib/jobs-db";
import { MAX_HANDOVER_BATCH, MAX_PHOTO_BYTES, PHOTO_TYPES } from "@/lib/jobs";

type Ctx = { params: Promise<{ id: string }> };

// Photos taken when the item is handed over. Who may send them depends on the job's handover choice.
export async function POST(req: Request, { params }: Ctx) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "กรุณาเข้าสู่ระบบ" }, { status: 401 });
  const { id } = await params;

  const form = await req.formData().catch(() => null);
  const files = (form?.getAll("photos") ?? []).filter((f): f is File => f instanceof File && f.size > 0);
  const note = String(form?.get("note") ?? "").trim().slice(0, 300);
  if (!files.length) return NextResponse.json({ error: "เลือกรูปอย่างน้อย 1 รูป" }, { status: 400 });
  if (files.length > MAX_HANDOVER_BATCH) return NextResponse.json({ error: `ส่งได้ครั้งละไม่เกิน ${MAX_HANDOVER_BATCH} รูป` }, { status: 400 });
  if (files.some((f) => !PHOTO_TYPES.includes(f.type))) return NextResponse.json({ error: "รองรับเฉพาะ JPG, PNG, WEBP" }, { status: 400 });
  if (files.some((f) => f.size > MAX_PHOTO_BYTES)) return NextResponse.json({ error: "รูปละไม่เกิน 5 MB" }, { status: 400 });

  const res = await addHandoverPhotos(id, user.id, files, note);
  if (!res.ok) return NextResponse.json({ error: res.error }, { status: res.status });
  return NextResponse.json({ ok: true });
}
