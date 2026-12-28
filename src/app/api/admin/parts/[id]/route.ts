import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-guard";
import { markPartsBought } from "@/lib/center-parts";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const g = await requireAdmin();
  if ("error" in g) return g.error;
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const err = await markPartsBought(id, typeof body.note === "string" ? body.note : "");
  return err ? NextResponse.json({ error: err }, { status: 409 }) : NextResponse.json({ ok: true });
}
