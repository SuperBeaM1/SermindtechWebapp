"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useT } from "@/i18n/client";
import { KeyRound, Loader2, Smartphone } from "lucide-react";
import { formatPhone, PASSWORD_HINT, passwordError } from "./AuthFlow";
import { OtpInput } from "./OtpInput";
import { PasswordInput } from "./PasswordInput";
import { Field, badCls, inputCls, okCls } from "./TechnicianFields";

type Errors = Partial<Record<"phone" | "code" | "password" | "confirm" | "terms" | "form", string>>;

const btn =
  "inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl btn-brand font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60";

/** First sign-in for a technician the admin added: phone + the admin's 6-digit code + new password. */
export function FirstPasswordForm() {
  const { t, tm } = useT();
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [loading, setLoading] = useState(false);
  const rawPhone = phone.replace(/\D/g, "");

  async function submit() {
    const next: Errors = {};
    if (!/^0[689]\d{8}$/.test(rawPhone)) next.phone = "กรุณากรอกเบอร์มือถือ 10 หลัก ขึ้นต้นด้วย 06, 08 หรือ 09";
    if (!/^\d{6}$/.test(code)) next.code = "กรุณากรอกรหัส 6 หลักที่ได้จากแอดมิน";
    const pw = passwordError(password);
    if (pw) next.password = pw;
    else if (confirm !== password) next.confirm = "รหัสผ่านทั้งสองช่องไม่ตรงกัน";
    if (!acceptTerms) next.terms = "กรุณายอมรับข้อตกลงการใช้งานและนโยบายความเป็นส่วนตัว";
    setErrors(next);
    if (Object.keys(next).length) return;
    setLoading(true);
    try {
      const res = await fetch("/api/auth/setup-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: rawPhone, code, password, acceptTerms }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.field === "code") setCode("");
        setLoading(false);
        return setErrors({ [data.field ?? "form"]: data.error ?? "เชื่อมต่อไม่ได้ กรุณาลองใหม่" });
      }
      router.replace(data.next ?? "/dashboard");
      router.refresh();
    } catch {
      setLoading(false);
      setErrors({ form: "เชื่อมต่อไม่ได้ กรุณาลองใหม่" });
    }
  }

  return (
    <section aria-labelledby="setup-title">
      <span className="mb-5 grid size-14 place-items-center chip chip-violet rounded-2xl">
        <KeyRound className="size-7" aria-hidden />
      </span>
      <h1 id="setup-title" className="text-2xl font-bold text-foreground sm:text-3xl">
        {t("ตั้งรหัสผ่านครั้งแรก")}
      </h1>
      <p className="mt-2 text-muted-foreground">{t("สำหรับช่างที่แอดมินสร้างบัญชีให้ กรอกเบอร์มือถือและรหัส 6 หลักที่ได้จากแอดมิน แล้วตั้งรหัสผ่านของคุณเอง")}</p>
      <form
        noValidate
        className="mt-8 space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <Field id="phone" label="เบอร์มือถือ" error={errors.phone}>
          <div className="relative">
            <Smartphone className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-slate-400" aria-hidden />
            <input
              id="phone"
              type="tel"
              inputMode="numeric"
              autoComplete="username"
              value={phone}
              onChange={(e) => setPhone(formatPhone(e.target.value))}
              placeholder="081-234-5678"
              aria-invalid={!!errors.phone}
              aria-describedby={errors.phone ? "phone-err" : undefined}
              className={`${inputCls} pl-12 tabular-nums tracking-wide ${errors.phone ? badCls : okCls}`}
            />
          </div>
        </Field>
        <div>
          <p className="mb-1.5 text-sm font-medium text-foreground">{t("รหัส 6 หลักจากแอดมิน")}</p>
          <OtpInput
            value={code}
            disabled={loading}
            invalid={!!errors.code}
            onChange={(v) => {
              setCode(v);
              if (errors.code) setErrors((e) => ({ ...e, code: undefined }));
            }}
          />
          {errors.code && (
            <p role="alert" className="mt-1.5 text-sm text-destructive">
              {tm(errors.code)}
            </p>
          )}
        </div>
        <Field id="password" label="ตั้งรหัสผ่าน" error={errors.password} hint={PASSWORD_HINT}>
          <PasswordInput id="password" value={password} onChange={setPassword} invalid={!!errors.password} autoComplete="new-password" />
        </Field>
        <Field id="confirm" label="ยืนยันรหัสผ่าน" error={errors.confirm}>
          <PasswordInput id="confirm" value={confirm} onChange={setConfirm} invalid={!!errors.confirm} autoComplete="new-password" />
        </Field>
        <div>
          <label htmlFor="acceptTerms" className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-foreground">
            <input
              id="acceptTerms"
              type="checkbox"
              checked={acceptTerms}
              onChange={(e) => {
                setAcceptTerms(e.target.checked);
                if (e.target.checked) setErrors((x) => ({ ...x, terms: undefined }));
              }}
              aria-invalid={!!errors.terms}
              aria-describedby={errors.terms ? "terms-err" : undefined}
              className="mt-0.5 size-5 shrink-0 cursor-pointer accent-[var(--color-primary)]"
            />
            <span>
              {t("ฉันได้อ่านและยอมรับ")}{" "}
              <Link href="/terms" target="_blank" className="font-semibold text-primary underline-offset-2 hover:underline">
                {t("ข้อตกลงการใช้งาน")}
              </Link>{" "}
              {t("และ")}{" "}
              <Link href="/privacy" target="_blank" className="font-semibold text-primary underline-offset-2 hover:underline">
                {t("นโยบายความเป็นส่วนตัว (PDPA)")}
              </Link>
            </span>
          </label>
          {errors.terms && (
            <p id="terms-err" role="alert" className="mt-1.5 text-sm text-destructive">
              {tm(errors.terms)}
            </p>
          )}
        </div>
        {errors.form && (
          <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-destructive">
            {tm(errors.form)}
          </p>
        )}
        <button type="submit" disabled={loading} className={btn}>
          {loading && <Loader2 className="size-5 animate-spin" aria-hidden />}
          {t("ตั้งรหัสผ่านและเข้าสู่ระบบ")}
        </button>
      </form>
    </section>
  );
}
