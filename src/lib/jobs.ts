// Shared between client and server: job shape, labels, and validation.
import { makeT } from "../i18n/core";
import { DISPATCH_MODE, dispatchRequestErrors, type ContactPref } from "./dispatch";
import { SKILLS } from "./technician";

export { DISPATCH_MODE, OPEN_CATEGORIES } from "./dispatch";

export const JOB_CATEGORIES = SKILLS;
export const JOB_MODES = {
  express: { label: "เรียกด่วน", hint: "หาช่างใกล้ที่สุด ต้องการภายในวันนี้" },
  project: { label: "ประกาศงาน", hint: "งานโครงการ เลือกช่างจากผู้เสนอราคาเอง" },
} as const;
export type JobMode = keyof typeof JOB_MODES;

export const JOB_STATUS = {
  open: { label: DISPATCH_MODE ? "รอแอดมินติดต่อ" : "รอช่างเสนอราคา", tone: "bg-amber-100 text-amber-900" },
  quoted: { label: "รอคุณยืนยันราคา", tone: "bg-violet-100 text-violet-900" },
  assigned: { label: "ได้ช่างแล้ว", tone: "bg-emerald-100 text-emerald-900" },
  completed: { label: "เสร็จสิ้น", tone: "bg-slate-200 text-slate-800" },
  cancelled: { label: "ยกเลิก", tone: "bg-red-100 text-red-900" },
  declined: { label: "แอดมินไม่รับงานนี้", tone: "bg-red-100 text-red-900" },
} as const;
export type JobStatus = keyof typeof JOB_STATUS;

// How the item reaches the technician. Remote work (web / app) always uses "onsite".
export const HANDOVERS = {
  onsite: { label: "ช่างมาทำที่หน้างาน", hint: "ช่างเดินทางไปที่ที่อยู่ของคุณ" },
  pickup: { label: "ให้ช่างไปรับของมาซ่อม", hint: "เหมาะเมื่ออยู่ในพื้นที่ใกล้เคียงช่าง ช่างจะถ่ายรูปสภาพของตอนรับ" },
  dropoff: { label: "ฉันนำของไปส่งให้ช่างเอง", hint: "นัดสถานที่กับช่างหลังเลือกช่าง และคุณถ่ายรูปของตอนส่งไว้เป็นหลักฐาน" },
} as const;
export type Handover = keyof typeof HANDOVERS;
export const REMOTE_CATEGORIES: string[] = ["เขียนเว็บ / แอป"];
export const MAX_HANDOVER_PHOTOS = 6;
export const MAX_HANDOVER_BATCH = 4;

export const MAX_JOB_PHOTOS = 4;
export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

export type JobInput = {
  mode: JobMode;
  category: string;
  title: string;
  description: string;
  area: string;
  addressDetail: string;
  lat: number | null;
  lng: number | null;
  budgetMin: string;
  budgetMax: string;
  neededBy: string; // YYYY-MM-DD or ""
  handover: Handover;
  contactPref: ContactPref;
  callTime: string;
  catalogServiceId: string; // "" = not sure / other symptom
};

export type JobErrors = Partial<Record<keyof JobInput | "photos", string>>;

export function validateJob(j: JobInput): JobErrors {
  const e: JobErrors = {};
  const len = (v: string) => v.trim().length;
  if (!(j.mode in JOB_MODES)) e.mode = "เลือกรูปแบบงาน";
  if (!JOB_CATEGORIES.includes(j.category as never)) e.category = "เลือกประเภทงาน";
  if (len(j.title) < 3 || len(j.title) > 100) e.title = "หัวข้อ 3–100 ตัวอักษร";
  if (len(j.description) < 10 || len(j.description) > 2000) e.description = "อธิบายปัญหาอย่างน้อย 10 ตัวอักษร";
  if (len(j.area) < 2 || len(j.area) > 120) e.area = "กรอกเขต/อำเภอ และจังหวัด";
  if (j.addressDetail.length > 300) e.addressDetail = "ไม่เกิน 300 ตัวอักษร";
  if ((j.lat === null) !== (j.lng === null)) e.lat = "พิกัดไม่ครบ";
  if (DISPATCH_MODE) {
    // The admin sets the price, so there is no budget. Category, pin and contact rules live in dispatch.ts.
    Object.assign(e, dispatchRequestErrors({ ...j, lat: j.lat, remote: REMOTE_CATEGORIES }));
  } else {
    const min = Number(j.budgetMin);
    const max = Number(j.budgetMax);
    if (j.budgetMin === "" || !Number.isInteger(min) || min < 0) e.budgetMin = "กรอกงบขั้นต่ำ (บาท)";
    if (j.budgetMax === "" || !Number.isInteger(max) || max < Math.max(min, 1) || max > 10_000_000)
      e.budgetMax = "งบสูงสุดต้องไม่น้อยกว่างบขั้นต่ำ";
  }
  if (!(j.handover in HANDOVERS)) e.handover = "เลือกวิธีรับ-ส่งของ";
  if (j.mode === "project" && j.neededBy && !/^\d{4}-\d{2}-\d{2}$/.test(j.neededBy)) e.neededBy = "วันที่ไม่ถูกต้อง";
  return e;
}

type T = (key: string, vars?: Record<string, string | number>) => string;
const thai: T = makeT({}).t;

/** "1,200 บาท". Pass t to show the currency word in the reader's language. */
export const baht = (n: number, t: T = thai) => `${n.toLocaleString("en-US")} ${t("บาท")}`;

export function timeAgo(iso: string, t: T = thai) {
  const s = Math.max(0, (Date.now() - Date.parse(iso)) / 1000);
  if (s < 60) return t("เมื่อสักครู่");
  if (s < 3600) return t("{n} นาทีที่แล้ว", { n: Math.floor(s / 60) });
  if (s < 86400) return t("{n} ชั่วโมงที่แล้ว", { n: Math.floor(s / 3600) });
  return t("{n} วันที่แล้ว", { n: Math.floor(s / 86400) });
}
