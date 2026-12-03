import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { PlatformError, payForJob } from "@/lib/platform";

/** Simulated escrow payment. No real money moves. */
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user || user.role !== "customer") return NextResponse.json({ error: "เฉพาะบัญชีผู้ว่าจ้าง" }, { status: 403 });
  const { id } = await params;
  try {
    await payForJob(id, user.id);
  } catch (e) {
    if (e instanceof PlatformError) return NextResponse.json({ error: e.message }, { status: 409 });
    throw e;
  }
  return NextResponse.json({ ok: true });
}
