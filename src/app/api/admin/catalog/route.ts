import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-guard";
import { addCatalogItem } from "@/lib/catalog-db";

export async function POST(req: Request) {
  const g = await requireAdmin();
  if ("error" in g) return g.error;
  const body = await req.json().catch(() => ({}));
  const r = await addCatalogItem({
    category: typeof body.category === "string" ? body.category : "",
    name: typeof body.name === "string" ? body.name : "",
    price: Number(body.price),
  });
  if (!r.ok) return NextResponse.json({ error: r.error }, { status: r.status });
  return NextResponse.json({ id: r.id });
}
