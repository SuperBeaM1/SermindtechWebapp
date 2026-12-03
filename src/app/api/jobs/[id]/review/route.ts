import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { ReviewError, createReview } from "@/lib/jobs-db";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user || user.role !== "customer") return NextResponse.json({ error: "เฉพาะบัญชีผู้ว่าจ้าง" }, { status: 403 });
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const rating = Number(body.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5)
    return NextResponse.json({ error: "เลือกคะแนน 1–5 ดาว", field: "rating" }, { status: 400 });
  const comment = typeof body.comment === "string" ? body.comment : "";
  if (comment.length > 500) return NextResponse.json({ error: "ความเห็นยาวเกิน 500 ตัวอักษร", field: "comment" }, { status: 400 });
  try {
    await createReview(id, user.id, rating, comment);
  } catch (e) {
    if (e instanceof ReviewError) return NextResponse.json({ error: e.message }, { status: 409 });
    throw e;
  }
  return NextResponse.json({ ok: true });
}
