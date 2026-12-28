import "server-only";
import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { getLineTarget } from "./db";
import { lineAllowed, type NotifyKind } from "./notify-kinds";

/** LINE Official Account that sends notifications. */
export const LINE_OA_ID = "@464ynekq";
export const SITE_URL = process.env.SITE_URL || "https://sermindtech.com";
const TOKEN = process.env.LINE_CHANNEL_ACCESS_TOKEN;
const SECRET = process.env.LINE_CHANNEL_SECRET;
/** LINE is on when both Messaging API values are set. */
export const LINE_LIVE = !!TOKEN && !!SECRET;
export const LINK_TTL_MS = 10 * 60_000;

/** 8 characters without look-alikes (0/O, 1/I/L): hard to guess, easy to read. */
export function generateLinkCode() {
  const abc = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 8 }, () => abc[randomInt(abc.length)]).join("");
}

/** Opens the OA chat with "LINK <code>" typed in, so the user only taps send. */
export const linkChatUrl = (code: string) =>
  `https://line.me/R/oaMessage/${encodeURIComponent(LINE_OA_ID)}/?${encodeURIComponent(`LINK ${code}`)}`;

/** Checks the x-line-signature header against the raw request body. */
export function verifySignature(rawBody: string, signature: string | null) {
  if (!SECRET || !signature) return false;
  const want = Buffer.from(createHmac("sha256", SECRET).update(rawBody).digest("base64"));
  const got = Buffer.from(signature);
  return got.length === want.length && timingSafeEqual(got, want);
}

async function call(path: string, body: unknown) {
  const res = await fetch(`https://api.line.me/v2/bot/message/${path}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(4000),
  });
  if (!res.ok) throw new Error(`LINE ${path} failed: ${res.status} ${await res.text().catch(() => "")}`);
}

export async function replyText(replyToken: string, text: string) {
  if (!LINE_LIVE) return;
  try {
    await call("reply", { replyToken, messages: [{ type: "text", text }] });
  } catch (e) {
    console.error(e instanceof Error ? e.message : e);
  }
}

/** Sends a notification to the user's linked LINE. Never throws: the web notification is already saved. */
export async function pushLineNotification(userId: string, title: string, body: string, href: string, kind: NotifyKind = "jobs") {
  if (!LINE_LIVE) return;
  try {
    const target = await getLineTarget(userId);
    if (!target || !lineAllowed(target.mute, kind)) return;
    const { to } = target;
    const text = [title, body, href ? `ดูรายละเอียด: ${SITE_URL}${href}` : ""].filter(Boolean).join("\n");
    await call("push", { to, messages: [{ type: "text", text: text.slice(0, 1000) }] });
  } catch (e) {
    console.error(e instanceof Error ? e.message : e);
  }
}
