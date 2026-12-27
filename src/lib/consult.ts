// Guest consult: a customer leaves a phone number and a short description without signing in.
// Pure logic only (no server imports) so it can be unit tested and used in the browser.
import { OPEN_CATEGORIES } from "./dispatch.ts";

export const RESPONSE_TARGET_MIN = 3;
export const CONSULT_NAME_MAX = 60;
export const CONSULT_DESC_MIN = 10;
export const CONSULT_DESC_MAX = 1000;

export type ConsultInput = { name: string; phone: string; category: string; description: string };
export type ConsultStatus = "new" | "contacted" | "closed";

/** Same rule as normalizePhone in auth.ts (Thai mobile, 10 digits). */
function cleanPhone(v: string): string | null {
  let d = v.replace(/[\s-]/g, "");
  if (d.startsWith("+66")) d = "0" + d.slice(3);
  return /^0[689]\d{8}$/.test(d) ? d : null;
}

export function validateConsult(raw: Record<string, unknown>): { value: ConsultInput | null; errors: Record<string, string> } {
  const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  const name = str(raw.name);
  const phone = cleanPhone(str(raw.phone));
  const category = str(raw.category);
  const description = str(raw.description);
  const errors: Record<string, string> = {};
  if (!name || name.length > CONSULT_NAME_MAX) errors.name = `กรุณากรอกชื่อ (ไม่เกิน ${CONSULT_NAME_MAX} ตัวอักษร)`;
  if (!phone) errors.phone = "เบอร์โทรไม่ถูกต้อง";
  if (!OPEN_CATEGORIES.includes(category)) errors.category = "ตอนนี้เปิดรับเฉพาะงานคอมพิวเตอร์ / IT และเขียนเว็บ / แอป";
  if (description.length < CONSULT_DESC_MIN || description.length > CONSULT_DESC_MAX)
    errors.description = `เล่าอาการ ${CONSULT_DESC_MIN}–${CONSULT_DESC_MAX} ตัวอักษร`;
  if (Object.keys(errors).length || !phone) return { value: null, errors };
  return { value: { name, phone, category, description }, errors };
}

/** How long a request waited (or has been waiting) for the first admin reply, in whole minutes. */
export function responseState(createdAt: string, respondedAt: string | null, now: number) {
  const end = respondedAt ? Date.parse(respondedAt) : now;
  const ms = Math.max(0, end - Date.parse(createdAt));
  return { done: !!respondedAt, minutes: Math.floor(ms / 60_000), late: ms > RESPONSE_TARGET_MIN * 60_000 };
}
