import { NextResponse } from "next/server";
import { getCatalogItem } from "@/lib/catalog-db";
import { getCurrentUser } from "@/lib/auth";
import { createJob } from "@/lib/jobs-db";
import { HANDOVERS, MAX_JOB_PHOTOS, MAX_PHOTO_BYTES, PHOTO_TYPES, REMOTE_CATEGORIES, validateJob, type Handover, type JobInput } from "@/lib/jobs";
import type { ContactPref } from "@/lib/dispatch";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "กรุณาเข้าสู่ระบบ" }, { status: 401 });
  if (user.role !== "customer") return NextResponse.json({ error: "เฉพาะบัญชีผู้ว่าจ้าง" }, { status: 403 });

  const form = await req.formData().catch(() => null);
  let raw: Record<string, unknown> = {};
  try {
    raw = JSON.parse(String(form?.get("data") ?? "{}"));
  } catch {}
  const str = (v: unknown) => (typeof v === "string" ? v : "");
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
  const input: JobInput = {
    mode: raw.mode === "express" ? "express" : "project",
    category: str(raw.category),
    title: str(raw.title),
    description: str(raw.description),
    area: str(raw.area),
    addressDetail: str(raw.addressDetail),
    lat: num(raw.lat),
    lng: num(raw.lng),
    budgetMin: str(raw.budgetMin),
    budgetMax: str(raw.budgetMax),
    neededBy: str(raw.neededBy),
    handover: typeof raw.handover === "string" && raw.handover in HANDOVERS ? (raw.handover as Handover) : "onsite",
    contactPref: raw.contactPref === "call" ? "call" : raw.contactPref === "chat" ? "chat" : ("" as ContactPref),
    callTime: str(raw.callTime),
    catalogServiceId: str(raw.catalogServiceId),
  };
  if (REMOTE_CATEGORIES.includes(input.category)) input.handover = "onsite";
  const errors = validateJob(input);

  const photos = (form?.getAll("photos") ?? []).filter((f): f is File => f instanceof File && f.size > 0);
  if (photos.length > MAX_JOB_PHOTOS) errors.photos = `แนบรูปได้สูงสุด ${MAX_JOB_PHOTOS} รูป`;
  else if (photos.some((f) => !PHOTO_TYPES.includes(f.type))) errors.photos = "รองรับเฉพาะ JPG, PNG, WEBP";
  else if (photos.some((f) => f.size > MAX_PHOTO_BYTES)) errors.photos = "รูปละไม่เกิน 5 MB";

  // The price always comes from the catalog row, never from the browser.
  const service = input.catalogServiceId ? await getCatalogItem(input.catalogServiceId) : null;
  if (input.catalogServiceId && (!service || !service.active || service.category !== input.category))
    errors.catalogServiceId = "บริการนี้ปิดแล้ว กรุณาเลือกใหม่";

  if (Object.keys(errors).length) return NextResponse.json({ error: "ข้อมูลไม่ครบ", errors }, { status: 400 });
  const id = await createJob(user.id, input, photos, service);
  return NextResponse.json({ id });
}
