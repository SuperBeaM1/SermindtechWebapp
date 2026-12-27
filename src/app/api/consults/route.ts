import { NextResponse } from "next/server";
import { validateConsult } from "@/lib/consult";
import { createConsult } from "@/lib/consult-db";
import { rateLimit } from "@/lib/rate-limit";

/** Public: no sign-in needed. */
export async function POST(req: Request) {
  const limited = await rateLimit(req, "consult");
  if (limited) return limited;
  const raw = await req.json().catch(() => null);
  if (!raw || typeof raw !== "object") return NextResponse.json({ error: "ข้อมูลไม่ครบ" }, { status: 400 });
  // Hidden field that people never fill; bots usually do. Pretend it worked.
  if (typeof raw.website === "string" && raw.website.trim()) return NextResponse.json({ ok: true });
  const { value, errors } = validateConsult(raw);
  if (!value) return NextResponse.json({ error: "ข้อมูลไม่ครบ", errors }, { status: 400 });
  await createConsult(value);
  return NextResponse.json({ ok: true });
}
