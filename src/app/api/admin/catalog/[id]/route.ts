import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-guard";
import { updateCatalogItem } from "@/lib/catalog-db";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const g = await requireAdmin();
  if ("error" in g) return g.error;
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const r = await updateCatalogItem(id, body && typeof body === "object" ? body : {});
  if (!r.ok) return NextResponse.json({ error: r.error }, { status: r.status });
  return NextResponse.json({ ok: true });
}
