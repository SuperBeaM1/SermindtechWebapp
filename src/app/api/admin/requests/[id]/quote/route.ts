import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-guard";
import { sendQuote } from "@/lib/dispatch-db";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const g = await requireAdmin();
  if ("error" in g) return g.error;
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const km = body.travelKm === null || body.travelKm === "" || body.travelKm === undefined ? null : Number(body.travelKm);
  const r = await sendQuote({
    jobId: id,
    technicianId: typeof body.technicianId === "string" ? body.technicianId : "",
    servicePrice: Number(body.servicePrice),
    travelKm: km !== null && Number.isFinite(km) ? km : null,
    parts: body.parts === undefined ? [] : body.parts,
    source: body.source === "catalog" ? "catalog" : "manual",
    catalogServiceId: typeof body.catalogServiceId === "string" ? body.catalogServiceId : undefined,
    adminId: g.user.id,
  });
  if (!r.ok) return NextResponse.json({ error: r.error }, { status: r.status });
  return NextResponse.json({ ok: true, quoteNo: r.quoteNo });
}
