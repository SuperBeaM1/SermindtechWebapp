/** Kinds of notification a user can keep off LINE. Web notifications are always saved. */
export const NOTIFY_KINDS = ["messages", "jobs", "payments", "admin"] as const;
export type NotifyKind = (typeof NOTIFY_KINDS)[number];

/** Thai label keys for the settings page (translated through the dictionaries). */
export const NOTIFY_KIND_LABELS: Record<NotifyKind, { label: string; hint: string }> = {
  messages: { label: "แชตและข้อความ", hint: "ข้อความใหม่ แอดมินตอบกลับ และรูปที่ส่งในงาน" },
  jobs: { label: "งานและราคา", hint: "ราคาใหม่ งานที่ได้รับมอบหมาย การยกเลิก รีวิว และผลยืนยันตัวตน" },
  payments: { label: "การเงิน", hint: "มัดจำ ชำระเงิน ใบเสร็จ เงินเข้ากระเป๋า ถอนเงิน และคืนเงิน" },
  admin: { label: "งานแอดมิน", hint: "คำขอซ่อมใหม่ สลิปรอตรวจ ใบสมัครช่าง ถอนเงิน และข้อพิพาท" },
};

/** Known kinds, each once, in NOTIFY_KINDS order; null when the input is not a list of known kinds. */
export function sanitizeMute(raw: unknown): NotifyKind[] | null {
  if (!Array.isArray(raw) || raw.some((k) => !NOTIFY_KINDS.includes(k as NotifyKind))) return null;
  return NOTIFY_KINDS.filter((k) => raw.includes(k));
}

/** Whether a notification of `kind` may go to LINE for a user who muted `mute`. */
export const lineAllowed = (mute: readonly string[] | null | undefined, kind: NotifyKind) => !mute?.includes(kind);
