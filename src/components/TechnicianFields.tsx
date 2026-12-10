"use client";

import { useState } from "react";
import { FileCheck2, Loader2, Paperclip, Plus, Trash2 } from "lucide-react";
import { useT } from "@/i18n/client";
import {
  EDUCATION_LEVELS,
  EDUCATION_STATUSES,
  MAX_CERTS,
  MAX_UPLOAD_BYTES,
  SKILLS,
  ageFrom,
  type ProfileErrors,
  type TechnicianProfile,
} from "@/lib/technician";

export const inputCls =
  "h-12 w-full rounded-xl border bg-card px-4 text-base text-foreground placeholder:text-slate-400 transition-colors duration-150 focus:outline-none focus:ring-4";
export const okCls = "border-border focus:border-primary focus:ring-violet-200";
export const badCls = "border-destructive focus:ring-red-200";

export function Field({
  id,
  label,
  error,
  hint,
  optional,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  optional?: boolean;
  children: React.ReactNode;
}) {
  // Labels, hints and errors are Thai keys (errors may come from the API): translated here.
  const { t, tm } = useT();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-foreground">
        {tm(label)}
        {optional && <span className="font-normal text-muted-foreground"> ({t("ไม่บังคับ")})</span>}
      </label>
      {children}
      {error ? (
        <p id={`${id}-err`} role="alert" className="mt-1.5 text-sm text-destructive">
          {tm(error)}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-sm text-muted-foreground">{tm(hint)}</p>
      ) : null}
    </div>
  );
}

const ctl = (err?: string) => ({
  "aria-invalid": !!err,
  className: `${inputCls} ${err ? badCls : okCls}`,
});

type Props = {
  step: 2 | 3;
  value: TechnicianProfile;
  onChange: (p: TechnicianProfile) => void;
  errors: ProfileErrors;
};

export function TechnicianFields({ step, value: p, onChange, errors }: Props) {
  const { t, tm } = useT();
  const set = <K extends keyof TechnicianProfile>(k: K, v: TechnicianProfile[K]) => onChange({ ...p, [k]: v });
  const today = new Date().toISOString().slice(0, 10);
  const age = p.birthDate ? ageFrom(p.birthDate) : NaN;

  if (step === 2) {
    return (
      <div className="space-y-5">
        <Field
          id="birthDate"
          label="วันเกิด"
          error={errors.birthDate}
          hint={Number.isFinite(age) && age >= 0 ? t("อายุ {n} ปี", { n: age }) : t("ใช้คำนวณอายุ (ต้อง 18 ปีขึ้นไป)")}
        >
          <input
            id="birthDate"
            type="date"
            max={today}
            value={p.birthDate}
            onChange={(e) => set("birthDate", e.target.value)}
            autoComplete="bday"
            {...ctl(errors.birthDate)}
          />
        </Field>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="educationLevel" label="ระดับการศึกษา" error={errors.educationLevel}>
            <select
              id="educationLevel"
              value={p.educationLevel}
              onChange={(e) => set("educationLevel", e.target.value)}
              {...ctl(errors.educationLevel)}
            >
              <option value="">{t("เลือก")}</option>
              {EDUCATION_LEVELS.map((l) => (
                <option key={l} value={l}>
                  {t(l)}
                </option>
              ))}
            </select>
          </Field>
          <Field id="educationStatus" label="สถานะ" error={errors.educationStatus}>
            <select
              id="educationStatus"
              value={p.educationStatus}
              onChange={(e) => set("educationStatus", e.target.value)}
              {...ctl(errors.educationStatus)}
            >
              <option value="">{t("เลือก")}</option>
              {EDUCATION_STATUSES.map((l) => (
                <option key={l} value={l}>
                  {t(l)}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <Field id="institution" label="สถาบันการศึกษา" error={errors.institution}>
          <input
            id="institution"
            value={p.institution}
            maxLength={120}
            onChange={(e) => set("institution", e.target.value)}
            placeholder={t("เช่น วิทยาลัยเทคนิคกรุงเทพ")}
            autoComplete="organization"
            {...ctl(errors.institution)}
          />
        </Field>
        <Field id="major" label="สาขาวิชา" error={errors.major}>
          <input
            id="major"
            value={p.major}
            maxLength={120}
            onChange={(e) => set("major", e.target.value)}
            placeholder={t("เช่น ช่างไฟฟ้ากำลัง")}
            {...ctl(errors.major)}
          />
        </Field>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <fieldset aria-describedby={errors.skills ? "skills-err" : undefined}>
        <legend className="mb-2 text-sm font-medium text-foreground">{t("ประเภทงานที่ถนัด")}</legend>
        <div className="flex flex-wrap gap-2">
          {SKILLS.map((k) => {
            const on = p.skills.includes(k);
            return (
              <label
                key={k}
                className={`inline-flex min-h-11 cursor-pointer items-center rounded-full border px-4 text-sm font-medium transition-colors duration-150 has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-violet-200 ${
                  on
                    ? "border-primary bg-primary text-on-primary"
                    : "border-border bg-card text-foreground hover:border-violet-300"
                }`}
              >
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={on}
                  onChange={() => set("skills", on ? p.skills.filter((x) => x !== k) : [...p.skills, k])}
                />
                {t(k)}
              </label>
            );
          })}
        </div>
        {errors.skills && (
          <p id="skills-err" role="alert" className="mt-1.5 text-sm text-destructive">
            {tm(errors.skills)}
          </p>
        )}
      </fieldset>

      <div className="grid gap-5 sm:grid-cols-[1fr_2fr]">
        <Field id="experienceYears" label="ประสบการณ์ (ปี)" error={errors.experienceYears}>
          <input
            id="experienceYears"
            type="number"
            inputMode="numeric"
            min={0}
            max={60}
            value={p.experienceYears}
            onChange={(e) => set("experienceYears", e.target.value)}
            placeholder="0"
            {...ctl(errors.experienceYears)}
          />
        </Field>
        <Field id="serviceArea" label="พื้นที่ให้บริการ" error={errors.serviceArea}>
          <input
            id="serviceArea"
            value={p.serviceArea}
            maxLength={120}
            onChange={(e) => set("serviceArea", e.target.value)}
            placeholder={t("เช่น บางนา, กรุงเทพฯ")}
            {...ctl(errors.serviceArea)}
          />
        </Field>
      </div>

      <Certificates value={p} set={set} errors={errors} />

      <Field id="bio" label="แนะนำตัว" optional error={errors.bio} hint={`${p.bio.length}/500`}>
        <textarea
          id="bio"
          rows={3}
          maxLength={500}
          value={p.bio}
          onChange={(e) => set("bio", e.target.value)}
          placeholder={t("เล่าประสบการณ์ ผลงาน หรือเครื่องมือที่มี")}
          className={`w-full rounded-xl border bg-card px-4 py-3 text-base text-foreground placeholder:text-slate-400 transition-colors duration-150 focus:outline-none focus:ring-4 ${errors.bio ? badCls : okCls}`}
        />
      </Field>
    </div>
  );
}

function Certificates({
  value: p,
  set,
  errors,
}: {
  value: TechnicianProfile;
  set: <K extends keyof TechnicianProfile>(k: K, v: TechnicianProfile[K]) => void;
  errors: ProfileErrors;
}) {
  const { t, tm } = useT();
  const [uploading, setUploading] = useState<number | null>(null);
  const [fileErr, setFileErr] = useState<Record<number, string>>({});
  const certs = p.certificates;

  const update = (i: number, patch: Partial<(typeof certs)[number]>) =>
    set(
      "certificates",
      certs.map((c, j) => (j === i ? { ...c, ...patch } : c)),
    );

  async function upload(i: number, file: File) {
    setFileErr((e) => ({ ...e, [i]: "" }));
    if (file.size > MAX_UPLOAD_BYTES) return setFileErr((e) => ({ ...e, [i]: "ไฟล์ต้องไม่เกิน 5 MB" }));
    setUploading(i);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/uploads", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) return setFileErr((e) => ({ ...e, [i]: data.error }));
      update(i, { fileId: data.id, fileName: data.name });
    } catch {
      setFileErr((e) => ({ ...e, [i]: "อัปโหลดไม่สำเร็จ กรุณาลองใหม่" }));
    } finally {
      setUploading(null);
    }
  }

  return (
    <fieldset>
      <legend className="text-sm font-medium text-foreground">
        {t("ใบรับรอง / ใบอนุญาต / วุฒิบัตร")} <span className="font-normal text-muted-foreground">({t("ไม่บังคับ")})</span>
      </legend>
      <p className="mt-1 text-sm text-muted-foreground">
        {t("เช่น ใบรับรองมาตรฐานฝีมือแรงงาน, ใบอนุญาตช่างไฟฟ้า, บัตรนักศึกษา")}
      </p>

      <ul className="mt-3 space-y-3">
        {certs.map((c, i) => {
          const err = errors[`cert${i}`];
          return (
            <li key={i} className="rounded-xl border border-border bg-muted/50 p-4">
              <div className="flex items-start gap-2">
                <div className="grid flex-1 gap-3">
                  <input
                    aria-label={t("ชื่อใบรับรองที่ {n}", { n: i + 1 })}
                    value={c.name}
                    maxLength={120}
                    onChange={(e) => update(i, { name: e.target.value })}
                    placeholder={t("ชื่อใบรับรอง")}
                    {...ctl(err)}
                  />
                  <div className="grid grid-cols-[2fr_1fr] gap-3">
                    <input
                      aria-label={t("หน่วยงานที่ออกใบรับรองที่ {n}", { n: i + 1 })}
                      value={c.issuer}
                      maxLength={120}
                      onChange={(e) => update(i, { issuer: e.target.value })}
                      placeholder={t("หน่วยงานที่ออก")}
                      className={`${inputCls} ${okCls}`}
                    />
                    <input
                      aria-label={t("ปีที่ได้รับใบรับรองที่ {n}", { n: i + 1 })}
                      value={c.year}
                      inputMode="numeric"
                      maxLength={4}
                      onChange={(e) => update(i, { year: e.target.value.replace(/\D/g, "") })}
                      placeholder={t("ปี")}
                      className={`${inputCls} ${okCls} tabular-nums`}
                    />
                  </div>
                  {err && (
                    <p role="alert" className="text-sm text-destructive">
                      {tm(err)}
                    </p>
                  )}

                  {c.fileId ? (
                    <p className="flex min-h-11 items-center gap-2 text-sm text-success">
                      <FileCheck2 className="size-5 shrink-0" aria-hidden />
                      <span className="truncate">{c.fileName}</span>
                      <button
                        type="button"
                        onClick={() => update(i, { fileId: undefined, fileName: undefined })}
                        className="ml-auto shrink-0 cursor-pointer rounded font-medium text-muted-foreground underline hover:text-foreground"
                      >
                        {t("เปลี่ยนไฟล์")}
                      </button>
                    </p>
                  ) : (
                    <label className="inline-flex min-h-11 w-fit cursor-pointer items-center gap-2 rounded-xl border border-dashed border-violet-300 bg-card px-4 text-sm font-medium text-primary transition-colors hover:bg-violet-50 has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-violet-200">
                      {uploading === i ? (
                        <Loader2 className="size-4 animate-spin" aria-hidden />
                      ) : (
                        <Paperclip className="size-4" aria-hidden />
                      )}
                      {uploading === i ? t("กำลังอัปโหลด…") : t("แนบไฟล์ (JPG, PNG, PDF ≤ 5 MB)")}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,application/pdf"
                        className="sr-only"
                        disabled={uploading !== null}
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) upload(i, f);
                          e.target.value = "";
                        }}
                      />
                    </label>
                  )}
                  {fileErr[i] && (
                    <p role="alert" className="text-sm text-destructive">
                      {tm(fileErr[i])}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    set(
                      "certificates",
                      certs.filter((_, j) => j !== i),
                    )
                  }
                  aria-label={t("ลบใบรับรองที่ {n}", { n: i + 1 })}
                  className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-xl text-muted-foreground transition-colors hover:bg-red-50 hover:text-destructive"
                >
                  <Trash2 className="size-5" aria-hidden />
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      {certs.length < MAX_CERTS && (
        <button
          type="button"
          onClick={() => set("certificates", [...certs, { name: "", issuer: "", year: "" }])}
          className="mt-3 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl px-3 text-sm font-semibold text-primary transition-colors hover:bg-violet-50 focus-visible:outline-2 focus-visible:outline-primary"
        >
          <Plus className="size-4" aria-hidden /> {t("เพิ่มใบรับรอง")}
        </button>
      )}
    </fieldset>
  );
}
