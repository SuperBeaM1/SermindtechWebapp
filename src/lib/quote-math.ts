// Quote money rules shared by client and server. Integer baht everywhere.
import { CENTER_RATE, centerFee } from "./split.ts";
import { OPEN_CATEGORIES, SERVICE_PRICE_MAX, SERVICE_PRICE_MIN } from "./dispatch.ts";

export type PartRow = { name: string; qty: number; unitPrice: number };

export const PARTS_MAX_ROWS = 20;
export const PART_NAME_MAX = 100;
export const PART_QTY_MAX = 99;
export const PART_PRICE_MAX = 1_000_000;

/** Null when `parts` is a valid list of part rows, else a Thai error message (literal text: it is a translation key). */
export function partsErrors(parts: unknown): string | null {
  if (!Array.isArray(parts)) return "รายการอะไหล่ไม่ถูกต้อง";
  if (parts.length > PARTS_MAX_ROWS) return "อะไหล่ได้สูงสุด 20 รายการ";
  for (const p of parts) {
    if (!p || typeof p !== "object") return "รายการอะไหล่ไม่ถูกต้อง";
    const { name, qty, unitPrice } = p as Record<string, unknown>;
    const n = typeof name === "string" ? name.trim() : "";
    if (n.length < 1 || n.length > PART_NAME_MAX) return "ชื่ออะไหล่ 1–100 ตัวอักษร";
    if (!Number.isInteger(qty) || (qty as number) < 1 || (qty as number) > PART_QTY_MAX) return "จำนวนอะไหล่ 1–99 ชิ้น";
    if (!Number.isInteger(unitPrice) || (unitPrice as number) < 0 || (unitPrice as number) > PART_PRICE_MAX)
      return "ราคาอะไหล่ต้องเป็นจำนวนเต็ม 0–1,000,000 บาท";
  }
  return null;
}

export const partsTotal = (parts: PartRow[]) => parts.reduce((s, p) => s + p.qty * p.unitPrice, 0);

/** Total the customer pays, and the center's fee, which comes from labor only (never travel or parts). */
export function quoteTotals(i: { servicePrice: number; travelFee: number; parts: PartRow[] }, rate = CENTER_RATE) {
  const pt = partsTotal(i.parts);
  return { partsTotal: pt, total: i.servicePrice + i.travelFee + pt, fee: centerFee(i.servicePrice, rate) };
}

export const formatQuoteNo = (year: number, seq: number) => `QT-${year}-${String(seq).padStart(6, "0")}`;

/** QT-YYYY- followed by at least 6 digits (the sequence keeps growing past 999,999). */
export const isQuoteNo = (s: string) => /^QT-\d{4}-\d{6,}$/.test(s);

export const CATALOG_NAME_MIN = 2;
export const CATALOG_NAME_MAX = 80;

/** Null when a standard-price item is valid, else a Thai error message. */
export function catalogItemErrors(i: { category: string; name: string; price: number }): string | null {
  if (!OPEN_CATEGORIES.includes(i.category)) return "เลือกหมวดที่เปิดรับ";
  const n = i.name.trim().length;
  if (n < CATALOG_NAME_MIN || n > CATALOG_NAME_MAX) return "ชื่อบริการ 2–80 ตัวอักษร";
  if (!Number.isInteger(i.price) || i.price < SERVICE_PRICE_MIN || i.price > SERVICE_PRICE_MAX) return "ราคาต้องเป็นจำนวนเต็ม 100–100,000 บาท";
  return null;
}

/** Label and badge colours for each quote status. */
export const QUOTE_STATUS: Record<string, { label: string; tone: string }> = {
  pending: { label: "รอลูกค้ายืนยัน", tone: "bg-amber-100 text-amber-800" },
  accepted: { label: "ลูกค้ายืนยันแล้ว", tone: "bg-emerald-100 text-emerald-800" },
  rejected: { label: "ลูกค้าไม่รับราคา", tone: "bg-red-100 text-red-800" },
  superseded: { label: "มีฉบับใหม่แทนแล้ว", tone: "bg-slate-100 text-slate-700" },
  withdrawn: { label: "ยกเลิกแล้ว", tone: "bg-slate-100 text-slate-700" },
};

/** Receipt numbers: RC-YYYY- followed by the sequence, at least 6 digits, never cut. */
export const formatReceiptNo = (year: number, seq: number) => `RC-${year}-${String(seq).padStart(6, "0")}`;
export const isReceiptNo = (s: string) => /^RC-\d{4}-\d{6,}$/.test(s);

export const RECEIPT_STATUS: Record<"paid" | "refunded", { label: string; tone: string }> = {
  paid: { label: "ชำระแล้ว", tone: "bg-emerald-100 text-emerald-800" },
  refunded: { label: "คืนเงินแล้ว", tone: "bg-slate-100 text-slate-700" },
};
