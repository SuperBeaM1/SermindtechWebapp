// Shared between client and server: technician profile shape, options, and validation.

export const EDUCATION_LEVELS = [
  "ม.3 / ม.6",
  "ปวช.",
  "ปวส.",
  "ปริญญาตรี",
  "ปริญญาโทขึ้นไป",
] as const;

export const EDUCATION_STATUSES = ["กำลังศึกษา", "จบการศึกษาแล้ว"] as const;

export const SKILLS = [
  "ไฟฟ้า",
  "ประปา",
  "แอร์ / เครื่องทำความเย็น",
  "ช่างไม้ / เฟอร์นิเจอร์",
  "ทาสี / ปูกระเบื้อง",
  "อิเล็กทรอนิกส์",
  "คอมพิวเตอร์ / IT",
  "เครื่องใช้ไฟฟ้า",
  "ยานยนต์",
  "เชื่อม / โลหะ",
  "เขียนเว็บ / แอป",
] as const;

export const MAX_CERTS = 8;
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const UPLOAD_TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"];

export type Certificate = {
  name: string;
  issuer: string;
  year: string;
  fileId?: string;
  fileName?: string;
};

export type TechnicianProfile = {
  birthDate: string; // YYYY-MM-DD
  educationLevel: string;
  educationStatus: string;
  institution: string;
  major: string;
  skills: string[];
  experienceYears: string;
  serviceArea: string;
  bio: string;
  certificates: Certificate[];
};

export const emptyProfile = (): TechnicianProfile => ({
  birthDate: "",
  educationLevel: "",
  educationStatus: "",
  institution: "",
  major: "",
  skills: [],
  experienceYears: "",
  serviceArea: "",
  bio: "",
  certificates: [],
});

export function ageFrom(birthDate: string, now = new Date()) {
  const b = new Date(birthDate);
  if (Number.isNaN(b.getTime())) return NaN;
  let age = now.getFullYear() - b.getFullYear();
  const m = now.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < b.getDate())) age--;
  return age;
}

export type ProfileErrors = Partial<Record<keyof TechnicianProfile | `cert${number}`, string>>;

/** Step 2 = personal & education, step 3 = skills & certificates. */
export function validateProfile(p: TechnicianProfile, step?: 2 | 3): ProfileErrors {
  const e: ProfileErrors = {};
  const s = (v: unknown, max: number) => typeof v === "string" && v.trim().length > 0 && v.length <= max;

  if (!step || step === 2) {
    const age = /^\d{4}-\d{2}-\d{2}$/.test(p.birthDate) ? ageFrom(p.birthDate) : NaN;
    if (Number.isNaN(age)) e.birthDate = "กรุณาเลือกวันเกิด";
    else if (age < 18) e.birthDate = "ต้องมีอายุอย่างน้อย 18 ปี";
    else if (age > 80) e.birthDate = "กรุณาตรวจสอบวันเกิด";
    if (!EDUCATION_LEVELS.includes(p.educationLevel as never)) e.educationLevel = "กรุณาเลือกระดับการศึกษา";
    if (!EDUCATION_STATUSES.includes(p.educationStatus as never)) e.educationStatus = "กรุณาเลือกสถานะการศึกษา";
    if (!s(p.institution, 120)) e.institution = "กรุณากรอกสถาบันการศึกษา";
    if (!s(p.major, 120)) e.major = "กรุณากรอกสาขาวิชา";
  }

  if (!step || step === 3) {
    if (!Array.isArray(p.skills) || p.skills.length === 0) e.skills = "เลือกอย่างน้อย 1 ประเภทงาน";
    else if (p.skills.some((k) => !SKILLS.includes(k as never))) e.skills = "ประเภทงานไม่ถูกต้อง";
    const yrs = Number(p.experienceYears);
    if (p.experienceYears === "" || !Number.isInteger(yrs) || yrs < 0 || yrs > 60)
      e.experienceYears = "กรอกจำนวนปี 0–60";
    if (!s(p.serviceArea, 120)) e.serviceArea = "กรุณากรอกพื้นที่ให้บริการ";
    if (typeof p.bio !== "string" || p.bio.length > 500) e.bio = "ไม่เกิน 500 ตัวอักษร";
    if (!Array.isArray(p.certificates) || p.certificates.length > MAX_CERTS) e.certificates = `ได้สูงสุด ${MAX_CERTS} รายการ`;
    else
      p.certificates.forEach((c, i) => {
        if (!s(c.name, 120)) e[`cert${i}`] = "กรุณากรอกชื่อใบรับรอง";
        else if (c.year && !/^\d{4}$/.test(c.year)) e[`cert${i}`] = "ปีต้องเป็นตัวเลข 4 หลัก (พ.ศ. หรือ ค.ศ.)";
      });
  }
  return e;
}

/** Keep only known fields, trimmed. */
export function sanitizeProfile(raw: unknown): TechnicianProfile {
  const r = (raw ?? {}) as Record<string, unknown>;
  const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  const certs = Array.isArray(r.certificates) ? r.certificates : [];
  return {
    birthDate: str(r.birthDate),
    educationLevel: str(r.educationLevel),
    educationStatus: str(r.educationStatus),
    institution: str(r.institution),
    major: str(r.major),
    skills: Array.isArray(r.skills) ? [...new Set(r.skills.filter((x): x is string => typeof x === "string"))] : [],
    experienceYears: str(String(r.experienceYears ?? "")),
    serviceArea: str(r.serviceArea),
    bio: str(r.bio),
    certificates: certs.slice(0, MAX_CERTS + 1).map((c) => {
      const o = (c ?? {}) as Record<string, unknown>;
      return {
        name: str(o.name),
        issuer: str(o.issuer),
        year: str(o.year),
        ...(str(o.fileId) ? { fileId: str(o.fileId) } : {}),
      };
    }),
  };
}
