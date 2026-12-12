// Admin-dispatch rules. No imports, so `node --test` can run the tests directly.

/** Admin talks to the customer, sets the price and assigns a technician. `false` restores technician bidding. */
export const DISPATCH_MODE = true;
export const OPEN_CATEGORIES: string[] = ["คอมพิวเตอร์ / IT", "เขียนเว็บ / แอป"];

export const TRAVEL_FREE_KM = 6;
export const TRAVEL_BAHT_PER_KM = 7;
export const SERVICE_PRICE_MIN = 100;
export const SERVICE_PRICE_MAX = 100_000;
export const CALL_TIME_MAX = 60;

export type ContactPref = "chat" | "call";
export const CONTACT_PREFS: ContactPref[] = ["chat", "call"];

type Point = { lat: number; lng: number };

/** Straight-line distance in km, rounded to 0.1. */
export function distanceKm(a: Point, b: Point): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * 6371 * Math.asin(Math.sqrt(h)) * 10) / 10;
}

/** Free for the first 6 km, then 7 baht for every started km. */
export function travelFee(km: number): number {
  return Math.max(0, Math.ceil(km - TRAVEL_FREE_KM)) * TRAVEL_BAHT_PER_KM;
}

/** The technician travels only for on-site work or a pickup, and never for remote categories. */
export function travelApplies(handover: string, category: string, remote: string[]): boolean {
  return (handover === "onsite" || handover === "pickup") && !remote.includes(category);
}

/** About 100 m: enough for pricing, vague enough for privacy. */
export function roundPin(n: number): number {
  return Math.round(n * 1000) / 1000;
}

export type QuoteBreakdown =
  | { ok: true; servicePrice: number; travelKm: number | null; travelFee: number; total: number }
  | { ok: false; error: string };

export function quoteBreakdown(i: { servicePrice: number; travelKm: number | null; travelApplies: boolean }): QuoteBreakdown {
  const p = i.servicePrice;
  if (!Number.isInteger(p) || p < SERVICE_PRICE_MIN || p > SERVICE_PRICE_MAX)
    return { ok: false, error: "ราคาค่าบริการต้องเป็นจำนวนเต็ม 100–100,000 บาท" };
  if (!i.travelApplies) return { ok: true, servicePrice: p, travelKm: null, travelFee: 0, total: p };
  const km = i.travelKm;
  if (km === null || !Number.isFinite(km) || km < 0 || km > 1000) return { ok: false, error: "กรุณากรอกระยะทาง (กม.)" };
  const rounded = Math.round(km * 10) / 10;
  const fee = travelFee(rounded);
  return { ok: true, servicePrice: p, travelKm: rounded, travelFee: fee, total: p + fee };
}

export function dispatchRequestErrors(i: {
  category: string;
  handover: string;
  lat: number | null;
  contactPref: string;
  callTime: string;
  remote: string[];
}): Partial<Record<"category" | "lat" | "contactPref" | "callTime", string>> {
  const e: Partial<Record<"category" | "lat" | "contactPref" | "callTime", string>> = {};
  if (!OPEN_CATEGORIES.includes(i.category)) e.category = "ตอนนี้เปิดรับเฉพาะงานคอมพิวเตอร์ / IT และเขียนเว็บ / แอป";
  if (travelApplies(i.handover, i.category, i.remote) && i.lat === null) e.lat = "กรุณาปักหมุดตำแหน่ง เพื่อคำนวณค่าเดินทาง";
  if (!CONTACT_PREFS.includes(i.contactPref as ContactPref)) e.contactPref = "เลือกช่องทางที่สะดวก";
  if (i.callTime.length > CALL_TIME_MAX) e.callTime = "ไม่เกิน 60 ตัวอักษร";
  return e;
}
