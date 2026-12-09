import { NextResponse } from "next/server";
import { getCurrentUser, hashOtp } from "@/lib/auth";
import { clearLineUserId, getOtp, saveOtp } from "@/lib/db";
import { generateLinkCode, LINE_LIVE, LINK_TTL_MS, linkChatUrl } from "@/lib/line";
import { rateLimit } from "@/lib/rate-limit";

const err = (message: string, status = 400) => NextResponse.json({ error: message }, { status });

/** Creates a one-time code; the user sends "LINK <code>" to the OA to link their LINE. */
export async function POST(req: Request) {
  const limited = await rateLimit(req, "otp");
  if (limited) return limited;
  const user = await getCurrentUser();
  if (!user) return err("กรุณาเข้าสู่ระบบ", 401);
  if (!LINE_LIVE) return err("ระบบแจ้งเตือนทาง LINE ยังไม่พร้อม", 503);

  let code = generateLinkCode();
  while (await getOtp(`line:${code}`)) code = generateLinkCode();
  const key = `line:${code}`;
  await saveOtp({
    phone: key,
    purpose: "line_link",
    codeHash: hashOtp(key, code),
    expiresAt: Date.now() + LINK_TTL_MS,
    attempts: 0,
    sentAt: Date.now(),
    pending: { userId: user.id } as never,
  });
  return NextResponse.json({ code, url: linkChatUrl(code), expiresIn: LINK_TTL_MS / 1000 });
}

export async function DELETE() {
  const user = await getCurrentUser();
  if (!user) return err("กรุณาเข้าสู่ระบบ", 401);
  await clearLineUserId({ userId: user.id });
  return NextResponse.json({ ok: true });
}
