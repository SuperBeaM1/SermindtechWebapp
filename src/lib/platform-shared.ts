// Shared by client and server.

/** Platform fee taken from each released payment (simulated escrow). */
export const PLATFORM_FEE_RATE = 0.1;
export const feeOf = (amount: number) => Math.round(amount * PLATFORM_FEE_RATE);

export const DOC_TYPES = {
  student_card: "บัตรนักศึกษา",
  national_id: "บัตรประชาชน",
  professional_license: "ใบอนุญาตวิชาชีพ / บัตรวิศวกร",
} as const;
export type DocType = keyof typeof DOC_TYPES;

export const VERIFY_STATUS = {
  pending: { label: "รอตรวจสอบ", tone: "bg-amber-100 text-amber-900" },
  approved: { label: "ยืนยันแล้ว", tone: "bg-emerald-100 text-emerald-900" },
  rejected: { label: "ไม่ผ่าน", tone: "bg-red-100 text-red-800" },
} as const;

export const WITHDRAW_STATUS = {
  requested: { label: "รอโอน", tone: "bg-amber-100 text-amber-900" },
  paid: { label: "โอนแล้ว", tone: "bg-emerald-100 text-emerald-900" },
  rejected: { label: "ถูกปฏิเสธ", tone: "bg-red-100 text-red-800" },
} as const;

/** Distance in km between two GPS points (haversine). */
export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export const NAME_MAX = 50;
export function validateName(first: unknown, last: unknown) {
  const e: { firstName?: string; lastName?: string } = {};
  const ok = (v: unknown) => typeof v === "string" && v.trim().length > 0 && v.trim().length <= NAME_MAX;
  if (!ok(first)) e.firstName = `กรอกชื่อ (ไม่เกิน ${NAME_MAX} ตัวอักษร)`;
  if (!ok(last)) e.lastName = `กรอกนามสกุล (ไม่เกิน ${NAME_MAX} ตัวอักษร)`;
  return e;
}
