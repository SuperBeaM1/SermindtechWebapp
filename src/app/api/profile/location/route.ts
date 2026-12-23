import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { clearBaseLocation, saveBaseLocation } from "@/lib/tech-extras";

async function technician() {
  const user = await getCurrentUser();
  return user && user.role === "technician" ? user : null;
}

export async function POST(req: Request) {
  const user = await technician();
  if (!user) return NextResponse.json({ error: "เฉพาะบัญชีช่าง" }, { status: 403 });
  const body = await req.json().catch(() => ({}));
  const lat = Number(body.lat);
  const lng = Number(body.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180)
    return NextResponse.json({ error: "พิกัดไม่ถูกต้อง" }, { status: 400 });
  await saveBaseLocation(user.id, lat, lng);
  return NextResponse.json({ ok: true });
}

export async function DELETE() {
  const user = await technician();
  if (!user) return NextResponse.json({ error: "เฉพาะบัญชีช่าง" }, { status: 403 });
  const problem = await clearBaseLocation(user.id);
  if (problem) return NextResponse.json({ error: problem }, { status: 409 });
  return NextResponse.json({ ok: true });
}
