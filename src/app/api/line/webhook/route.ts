import { NextResponse } from "next/server";
import { clearLineUserId, deleteOtp, getOtp, setLineUserId } from "@/lib/db";
import { replyText, SITE_URL, verifySignature } from "@/lib/line";

type LineEvent = {
  type: string;
  replyToken?: string;
  source?: { type: string; userId?: string };
  message?: { type: string; text?: string };
};

const WELCOME = `ขอบคุณที่เพิ่มเพื่อน SermindTech\nรับแจ้งเตือนงานทาง LINE ได้โดยกด "เชื่อม LINE" ที่หน้าบัญชี\n${SITE_URL}/account`;

/** LINE Messaging API webhook: links accounts ("LINK <code>") and unlinks on unfollow. */
export async function POST(req: Request) {
  const raw = await req.text();
  if (!verifySignature(raw, req.headers.get("x-line-signature")))
    return NextResponse.json({ error: "bad signature" }, { status: 401 });

  const events: LineEvent[] = (JSON.parse(raw) as { events?: LineEvent[] }).events ?? [];
  for (const ev of events) {
    const lineUserId = ev.source?.type === "user" ? ev.source.userId : undefined;
    if (!lineUserId) continue;
    try {
      if (ev.type === "unfollow") {
        await clearLineUserId({ lineUserId });
      } else if (ev.type === "follow" && ev.replyToken) {
        await replyText(ev.replyToken, WELCOME);
      } else if (ev.type === "message" && ev.message?.type === "text" && ev.replyToken) {
        await handleText(ev.message.text ?? "", lineUserId, ev.replyToken);
      }
    } catch (e) {
      console.error("line webhook", e instanceof Error ? e.message : e);
    }
  }
  return NextResponse.json({ ok: true });
}

async function handleText(text: string, lineUserId: string, replyToken: string) {
  const m = text.trim().match(/^LINK\s+([A-Z0-9]{8})$/i);
  if (!m) return; // ordinary chat: leave it for the OA's own replies
  const key = `line:${m[1].toUpperCase()}`;
  const rec = await getOtp(key);
  if (!rec || rec.purpose !== "line_link" || rec.expiresAt < Date.now() || !rec.pending?.userId) {
    await replyText(replyToken, `รหัสไม่ถูกต้องหรือหมดอายุ\nกรุณากด "เชื่อม LINE" ใหม่ที่หน้าบัญชี\n${SITE_URL}/account`);
    return;
  }
  await deleteOtp(key);
  await setLineUserId(rec.pending.userId, lineUserId);
  await replyText(replyToken, "เชื่อมบัญชี SermindTech เรียบร้อย\nต่อจากนี้คุณจะได้รับแจ้งเตือนงานทาง LINE นี้");
}
