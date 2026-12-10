import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { listNotifications, markAllRead, markRead } from "@/lib/platform";

const NO_STORE = { "Cache-Control": "no-store" };

/** Latest notifications for the header popup (the full list lives on /notifications). */
export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "กรุณาเข้าสู่ระบบ" }, { status: 401 });
  const asked = Number(new URL(req.url).searchParams.get("limit"));
  const limit = Number.isInteger(asked) && asked >= 1 && asked <= 10 ? asked : 5;
  return NextResponse.json({ items: await listNotifications(user.id, limit) }, { headers: NO_STORE });
}

/** No body: mark everything read. { id }: mark that one read. */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "กรุณาเข้าสู่ระบบ" }, { status: 401 });
  const body = await req.json().catch(() => null);
  if (body && typeof body.id === "string") await markRead(user.id, body.id);
  else await markAllRead(user.id);
  return NextResponse.json({ ok: true });
}
