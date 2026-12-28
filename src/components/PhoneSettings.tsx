"use client";

import { useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { useRefresh } from "@/lib/use-refresh";
import { formatPhone } from "./AuthFlow";
import { PasswordInput } from "./PasswordInput";
import { Field, badCls, inputCls, okCls } from "./TechnicianFields";
import { useT } from "@/i18n/client";

type Errors = Partial<Record<"phone" | "confirm" | "password" | "form", string>>;

/** Change the login phone: new number typed twice (no SMS check, so a typo would lock the user out) + password. */
export function PhoneSettings() {
  const { t, tm } = useT();
  const [refreshing, refresh] = useRefresh();
  const [phone, setPhone] = useState("");
  const [confirm, setConfirm] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const busy = saving || refreshing;
  const raw = (v: string) => v.replace(/\D/g, "");

  async function save() {
    const next: Errors = {};
    if (!/^0[689]\d{8}$/.test(raw(phone))) next.phone = "กรุณากรอกเบอร์มือถือ 10 หลัก ขึ้นต้นด้วย 06, 08 หรือ 09";
    else if (raw(confirm) !== raw(phone)) next.confirm = "เบอร์ทั้งสองช่องไม่ตรงกัน";
    if (!password) next.password = "กรุณากรอกรหัสผ่าน";
    setErrors(next);
    setDone(false);
    if (Object.keys(next).length) return;

    setSaving(true);
    const res = await fetch("/api/account/phone", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone: raw(phone), password }),
    }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    setSaving(false);
    if (!res?.ok) return setErrors({ [data?.field ?? "form"]: data?.error ?? "บันทึกไม่สำเร็จ ลองอีกครั้ง" });
    setPhone("");
    setConfirm("");
    setPassword("");
    setDone(true);
    refresh();
  }

  const phoneInput = (id: string, value: string, set: (v: string) => void, invalid: boolean) => (
    <input
      id={id}
      type="tel"
      inputMode="numeric"
      autoComplete="off"
      value={value}
      onChange={(e) => set(formatPhone(e.target.value))}
      placeholder="081-234-5678"
      aria-invalid={invalid}
      className={`${inputCls} tabular-nums tracking-wide ${invalid ? badCls : okCls}`}
    />
  );

  return (
    <form
      noValidate
      className="mt-4 space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="phone-new" label={t("เบอร์ใหม่")} error={errors.phone}>
          {phoneInput("phone-new", phone, setPhone, !!errors.phone)}
        </Field>
        <Field id="phone-confirm" label={t("พิมพ์เบอร์ใหม่อีกครั้ง")} error={errors.confirm}>
          {phoneInput("phone-confirm", confirm, setConfirm, !!errors.confirm)}
        </Field>
      </div>
      <Field id="phone-password" label={t("รหัสผ่านปัจจุบัน")} error={errors.password}>
        <PasswordInput id="phone-password" value={password} onChange={setPassword} invalid={!!errors.password} autoComplete="current-password" />
      </Field>
      {errors.form && (
        <p role="alert" className="text-sm text-destructive">
          {tm(errors.form)}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={busy}
          className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl btn-brand px-5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60"
        >
          {busy && <Loader2 className="size-4 animate-spin" aria-hidden />}
          {t("เปลี่ยนเบอร์มือถือ")}
        </button>
        {done && (
          <span role="status" className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700">
            <CheckCircle2 className="size-4" aria-hidden /> {t("เปลี่ยนเบอร์แล้ว ครั้งหน้าเข้าสู่ระบบด้วยเบอร์ใหม่")}
          </span>
        )}
      </div>
    </form>
  );
}
