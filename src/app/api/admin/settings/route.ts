import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-guard";
import { setPromoUntil } from "@/lib/settings";

/** Saves the promo end date (YYYY-MM-DD, Bangkok). An empty value ends the promo now. */
export async function PUT(req: Request) {
  const g = await requireAdmin();
  if ("error" in g) return g.error;
  const body = await req.json().catch(() => ({}));
  const v = typeof body.promoUntil === "string" ? body.promoUntil.trim() : "";
  if (v && (!/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(Date.parse(`${v}T00:00:00+07:00`))))
    return NextResponse.json({ error: "วันที่ไม่ถูกต้อง" }, { status: 400 });
  await setPromoUntil(v || null);
  return NextResponse.json({ ok: true });
}
