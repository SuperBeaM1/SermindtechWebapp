import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { paymentMode } from "@/lib/payment-config";
import { submitSlip } from "@/lib/payments";
import { PlatformError } from "@/lib/platform";
import { rateLimit } from "@/lib/rate-limit";

/** Customer uploads the transfer slip for a job (live payments only). */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (paymentMode() !== "live") return NextResponse.json({ error: "ยังไม่เปิดรับชำระเงินจริง" }, { status: 404 });
  const user = await getCurrentUser();
  if (!user || user.role !== "customer") return NextResponse.json({ error: "เฉพาะบัญชีผู้ว่าจ้าง" }, { status: 403 });
  const limited = await rateLimit(req, "slip");
  if (limited) return limited;
  const file = (await req.formData().catch(() => null))?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "ไม่พบไฟล์สลิป" }, { status: 400 });
  const { id } = await params;
  try {
    const status = await submitSlip(id, user.id, file);
    return NextResponse.json({ ok: true, status });
  } catch (e) {
    if (e instanceof PlatformError) return NextResponse.json({ error: e.message }, { status: 409 });
    throw e;
  }
}
