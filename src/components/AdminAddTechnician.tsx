"use client";

import { useState } from "react";
import { Check, Copy, Loader2, UserPlus } from "lucide-react";
import { useT } from "@/i18n/client";
import { formatDate } from "@/i18n/core";
import { emptyProfile, validateProfile, type ProfileErrors, type TechnicianProfile } from "@/lib/technician";
import { NAME_MAX, validateName } from "@/lib/platform-shared";
import { formatPhone } from "./AuthFlow";
import { Field, TechnicianFields, badCls, inputCls, okCls } from "./TechnicianFields";

type Errors = Partial<Record<"phone" | "firstName" | "lastName" | "form", string>>;
type Created = { name: string; phone: string; code: string; expiresAt: number; reissued?: boolean };

const btn =
  "inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-xl btn-brand px-6 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60";

/** Admin adds a technician who applied by phone or LINE, then sends them the first-login code. */
export function AdminAddTechnician() {
  const { t, tm } = useT();
  const [phone, setPhone] = useState("");
  const [name, setName] = useState({ firstName: "", lastName: "" });
  const [profile, setProfile] = useState<TechnicianProfile>(emptyProfile);
  const [errors, setErrors] = useState<Errors>({});
  const [profileErrors, setProfileErrors] = useState<ProfileErrors>({});
  const [loading, setLoading] = useState(false);
  const [created, setCreated] = useState<Created | null>(null);
  const rawPhone = phone.replace(/\D/g, "");

  async function submit() {
    const next: Errors = { ...validateName(name.firstName, name.lastName) };
    if (!/^0[689]\d{8}$/.test(rawPhone)) next.phone = "กรุณากรอกเบอร์มือถือ 10 หลัก ขึ้นต้นด้วย 06, 08 หรือ 09";
    const pe = validateProfile(profile);
    setErrors(next);
    setProfileErrors(pe);
    if (Object.keys(next).length || Object.keys(pe).length) return;
    setLoading(true);
    try {
      const res = await fetch("/api/admin/technicians", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: rawPhone, ...name, technician: profile }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.errors) setProfileErrors(data.errors);
        return setErrors({ [data.field ?? "form"]: data.error ?? "เชื่อมต่อไม่ได้ กรุณาลองใหม่" });
      }
      setCreated({ name: `${name.firstName} ${name.lastName}`, phone: rawPhone, code: data.code, expiresAt: data.expiresAt });
      setPhone("");
      setName({ firstName: "", lastName: "" });
      setProfile(emptyProfile());
    } catch {
      setErrors({ form: "เชื่อมต่อไม่ได้ กรุณาลองใหม่" });
    } finally {
      setLoading(false);
    }
  }

  if (created)
    return (
      <div className="space-y-4">
        <SetupCodeCard {...created} />
        <button type="button" onClick={() => setCreated(null)} className="h-11 cursor-pointer rounded-xl border border-border px-5 text-sm font-semibold hover:bg-muted">
          {t("เพิ่มช่างคนต่อไป")}
        </button>
      </div>
    );

  return (
    <form
      noValidate
      className="max-w-2xl space-y-6 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <div>
        <h2 className="flex items-center gap-2 text-lg font-semibold text-foreground">
          <UserPlus className="size-5 text-primary" aria-hidden /> {t("เพิ่มช่างที่สมัครทางโทรศัพท์หรือ LINE")}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {t("ระบบจะให้รหัส 6 หลัก ส่งให้ช่างไปตั้งรหัสผ่านเองที่ sermindtech.com/setup จากนั้นช่างส่งรูป หมุดที่ตั้ง และบัตรในหน้ายืนยันตัวตน แล้วแอดมินอนุมัติในแท็บผู้สมัครช่าง")}
        </p>
      </div>
      <Field id="tech-phone" label="เบอร์มือถือของช่าง" error={errors.phone}>
        <input
          id="tech-phone"
          type="tel"
          inputMode="numeric"
          value={phone}
          onChange={(e) => setPhone(formatPhone(e.target.value))}
          placeholder="081-234-5678"
          aria-invalid={!!errors.phone}
          className={`${inputCls} tabular-nums tracking-wide ${errors.phone ? badCls : okCls}`}
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        {(["firstName", "lastName"] as const).map((k) => (
          <Field key={k} id={`tech-${k}`} label={k === "firstName" ? "ชื่อ" : "นามสกุล"} error={errors[k]}>
            <input
              id={`tech-${k}`}
              value={name[k]}
              maxLength={NAME_MAX}
              onChange={(e) => setName((n) => ({ ...n, [k]: e.target.value }))}
              aria-invalid={!!errors[k]}
              className={`${inputCls} ${errors[k] ? badCls : okCls}`}
            />
          </Field>
        ))}
      </div>
      <TechnicianFields step={2} value={profile} onChange={setProfile} errors={profileErrors} />
      <TechnicianFields step={3} value={profile} onChange={setProfile} errors={profileErrors} />
      {errors.form && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-destructive">
          {tm(errors.form)}
        </p>
      )}
      <button type="submit" disabled={loading} className={btn}>
        {loading && <Loader2 className="size-5 animate-spin" aria-hidden />}
        {t("สร้างบัญชีช่างและออกรหัส")}
      </button>
    </form>
  );
}

/** The first-login code plus a ready-to-send message for LINE. Shown only once. */
export function SetupCodeCard({ name, phone, code, expiresAt, reissued }: Created) {
  const { t, locale } = useT();
  const [copied, setCopied] = useState(false);
  const until = formatDate(expiresAt, locale);
  const message = t("สวัสดีครับคุณ{name} แอดมิน SermindTech สร้างบัญชีช่างให้แล้ว\n1. เข้า https://sermindtech.com/setup\n2. กรอกเบอร์ {phone} และรหัส {code}\n3. ตั้งรหัสผ่านของคุณเอง แล้วส่งรูป หมุดที่ตั้ง และบัตรประชาชนในหน้ายืนยันตัวตน\nรหัสใช้ได้ถึง {date}", {
    name,
    phone,
    code,
    date: until,
  });
  return (
    <div role="status" className="max-w-xl rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-950">
      <p className="font-semibold">{reissued ? t("ออกรหัสใหม่ให้ {name} แล้ว รหัสเดิมใช้ไม่ได้", { name }) : t("สร้างบัญชีให้ {name} แล้ว", { name })}</p>
      <p className="mt-3 text-sm">{t("รหัสตั้งรหัสผ่านครั้งแรก")}</p>
      <p className="font-mono text-3xl font-bold tracking-[0.3em]">{code}</p>
      <p className="mt-1 text-sm">{t("ใช้ได้ถึง {date} · รหัสนี้แสดงครั้งเดียว ถ้าหายให้ออกรหัสใหม่ในแท็บผู้ใช้", { date: until })}</p>
      <pre className="mt-4 whitespace-pre-wrap rounded-xl bg-white/70 p-3 font-sans text-sm text-foreground">{message}</pre>
      <button
        type="button"
        onClick={() => navigator.clipboard.writeText(message).then(() => setCopied(true))}
        className="mt-3 inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl btn-brand px-4 text-sm font-semibold"
      >
        {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
        {copied ? t("คัดลอกแล้ว") : t("คัดลอกข้อความส่ง LINE")}
      </button>
    </div>
  );
}

/** Users tab: new first-login code for a technician who has not set a password yet. */
export function SetupCodeButton({ id, name, phone }: { id: string; name: string; phone: string }) {
  const { t, tm } = useT();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState<Created | null>(null);
  if (created) return <SetupCodeCard {...created} />;
  return (
    <span className="inline-flex flex-col items-end gap-1">
      <button
        type="button"
        disabled={loading}
        onClick={async () => {
          setLoading(true);
          setError("");
          const res = await fetch(`/api/admin/technicians/${id}/setup-code`, { method: "POST" }).catch(() => null);
          const data = res ? await res.json().catch(() => ({})) : {};
          setLoading(false);
          if (!res?.ok) return setError(data.error ?? "เชื่อมต่อไม่ได้ กรุณาลองใหม่");
          setCreated({ name, phone, code: data.code, expiresAt: data.expiresAt, reissued: true });
        }}
        className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-border px-3 text-sm font-medium hover:bg-muted disabled:opacity-60"
      >
        {loading && <Loader2 className="size-4 animate-spin" aria-hidden />}
        {t("ออกรหัสตั้งรหัสผ่าน")}
      </button>
      {error && <span role="alert" className="text-xs text-destructive">{tm(error)}</span>}
    </span>
  );
}
