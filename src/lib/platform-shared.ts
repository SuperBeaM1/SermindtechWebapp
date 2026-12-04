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

/** Thai banks for technician payouts (code: display name). */
export const BANKS = {
  BBL: "ธนาคารกรุงเทพ",
  KBANK: "ธนาคารกสิกรไทย",
  KTB: "ธนาคารกรุงไทย",
  SCB: "ธนาคารไทยพาณิชย์",
  BAY: "ธนาคารกรุงศรีอยุธยา",
  TTB: "ธนาคารทหารไทยธนชาต",
  GSB: "ธนาคารออมสิน",
  BAAC: "ธ.ก.ส.",
  GHB: "ธนาคารอาคารสงเคราะห์",
  UOB: "ธนาคารยูโอบี",
  CIMB: "ธนาคารซีไอเอ็มบี ไทย",
  KKP: "ธนาคารเกียรตินาคินภัทร",
  LHB: "ธนาคารแลนด์ แอนด์ เฮ้าส์",
  TISCO: "ธนาคารทิสโก้",
  ISBT: "ธนาคารอิสลามแห่งประเทศไทย",
} as const;
export type BankCode = keyof typeof BANKS;

export type PayoutInput = { bankCode: string; accountNumber: string; accountName: string };
export const cleanAccountNumber = (v: string) => v.replace(/[\s-]/g, "");

export function validatePayout(p: PayoutInput) {
  const e: Partial<Record<keyof PayoutInput, string>> = {};
  if (!(p.bankCode in BANKS)) e.bankCode = "เลือกธนาคาร";
  if (!/^[0-9]{10,15}$/.test(cleanAccountNumber(p.accountNumber))) e.accountNumber = "เลขบัญชีเป็นตัวเลข 10–15 หลัก";
  const n = p.accountName.trim().length;
  if (n < 2 || n > 100) e.accountName = "กรอกชื่อบัญชีตามสมุดบัญชี";
  return e;
}

/** Shows only the last 4 digits, e.g. xxx-x-x1234. */
export const maskAccount = (n: string) => `xxx-x-x${n.slice(-4)}`;

export const EMAIL_MAX = 254;
/** Lower-cased, trimmed email, or null when it is not a plausible address. */
export function normalizeEmail(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const e = input.trim().toLowerCase();
  return e.length <= EMAIL_MAX && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e) ? e : null;
}
