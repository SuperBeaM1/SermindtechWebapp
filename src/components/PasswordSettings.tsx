"use client";

import { useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { useRefresh } from "@/lib/use-refresh";
import { PASSWORD_HINT, passwordError } from "./AuthFlow";
import { PasswordInput } from "./PasswordInput";
import { Field } from "./TechnicianFields";
import { useT } from "@/i18n/client";

type Errors = Partial<Record<"current" | "password" | "confirm" | "form", string>>;

/** Set a first password (accounts made before passwords existed) or change it. */
export function PasswordSettings({ hasPassword }: { hasPassword: boolean }) {
  const { t, tm } = useT();
  const [refreshing, refresh] = useRefresh();
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const busy = saving || refreshing;

  async function save() {
    const next: Errors = {};
    if (hasPassword && !current) next.current = "กรุณากรอกรหัสผ่านปัจจุบัน";
    const pw = passwordError(password);
    if (pw) next.password = pw;
    else if (confirm !== password) next.confirm = "รหัสผ่านทั้งสองช่องไม่ตรงกัน";
    setErrors(next);
    setDone(false);
    if (Object.keys(next).length) return;

    setSaving(true);
    const res = await fetch("/api/account/password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ current, password }),
    }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    setSaving(false);
    if (!res?.ok) return setErrors({ [data?.field ?? "form"]: data?.error ?? "บันทึกไม่สำเร็จ ลองอีกครั้ง" });
    setCurrent("");
    setPassword("");
    setConfirm("");
    setDone(true);
    if (!hasPassword) refresh();
  }

  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      {hasPassword && (
        <Field id="pw-current" label={t("รหัสผ่านปัจจุบัน")} error={errors.current}>
          <PasswordInput id="pw-current" value={current} onChange={setCurrent} invalid={!!errors.current} autoComplete="current-password" />
        </Field>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="pw-new" label={hasPassword ? t("รหัสผ่านใหม่") : t("รหัสผ่าน")} error={errors.password} hint={PASSWORD_HINT}>
          <PasswordInput id="pw-new" value={password} onChange={setPassword} invalid={!!errors.password} autoComplete="new-password" />
        </Field>
        <Field id="pw-confirm" label={t("ยืนยันรหัสผ่าน")} error={errors.confirm}>
          <PasswordInput id="pw-confirm" value={confirm} onChange={setConfirm} invalid={!!errors.confirm} autoComplete="new-password" />
        </Field>
      </div>
      {errors.form && (
        <p role="alert" className="text-sm text-destructive">
          {tm(errors.form)}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={busy}
          className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-on-primary transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60"
        >
          {busy && <Loader2 className="size-4 animate-spin" aria-hidden />}
          {hasPassword ? t("เปลี่ยนรหัสผ่าน") : t("ตั้งรหัสผ่าน")}
        </button>
        {done && (
          <span role="status" className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700">
            <CheckCircle2 className="size-4" aria-hidden />{" "}{t("บันทึกรหัสผ่านแล้ว")}
          </span>
        )}
      </div>
    </form>
  );
}
