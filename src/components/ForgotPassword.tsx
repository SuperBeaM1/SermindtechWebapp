"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useT } from "@/i18n/client";
import { ArrowLeft, KeyRound, Loader2, Smartphone } from "lucide-react";
import { formatPhone, PASSWORD_HINT, passwordError } from "./AuthFlow";
import { OtpInput } from "./OtpInput";
import { PasswordInput } from "./PasswordInput";
import { Field, badCls, inputCls, okCls } from "./TechnicianFields";

type Errors = Partial<Record<"phone" | "code" | "password" | "confirm" | "form", string>>;

const btn =
  "inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary font-semibold text-on-primary transition-colors duration-150 hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60";

/** Phone -> code sent to the account's verified email -> new password (signs in). */
export function ForgotPassword() {
  const { t, tm } = useT();
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [devCode, setDevCode] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const rawPhone = phone.replace(/\D/g, "");

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  async function post(url: string, body: unknown) {
    setLoading(true);
    try {
      const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      return { ok: res.ok, data: await res.json().catch(() => ({})) };
    } catch {
      return { ok: false, data: { error: "เชื่อมต่อไม่ได้ กรุณาลองใหม่" } };
    } finally {
      setLoading(false);
    }
  }

  async function sendCode() {
    if (!/^0[689]\d{8}$/.test(rawPhone)) return setErrors({ phone: "กรุณากรอกเบอร์มือถือ 10 หลัก ขึ้นต้นด้วย 06, 08 หรือ 09" });
    setErrors({});
    const { ok, data } = await post("/api/auth/request-otp", { purpose: "reset", phone: rawPhone });
    if (!ok) return setErrors({ [sentTo && !data.field ? "code" : (data.field ?? "form")]: data.error });
    setSentTo(data.email);
    setDevCode(data.devCode ?? null);
    setCode("");
    setCooldown(data.resendIn ?? 60);
  }

  async function reset() {
    const next: Errors = {};
    if (!/^\d{6}$/.test(code)) next.code = "กรุณากรอกรหัส OTP 6 หลัก";
    const pw = passwordError(password);
    if (pw) next.password = pw;
    else if (confirm !== password) next.confirm = "รหัสผ่านทั้งสองช่องไม่ตรงกัน";
    setErrors(next);
    if (Object.keys(next).length) return;
    const { ok, data } = await post("/api/auth/reset-password", { phone: rawPhone, code, password });
    if (!ok) {
      if (data.field === "code") setCode("");
      return setErrors({ [data.field ?? "form"]: data.error });
    }
    setLoading(true);
    router.replace("/dashboard");
    router.refresh();
  }

  return (
    <section aria-labelledby="forgot-title">
      <Link
        href="/login"
        className="-ml-2 mb-6 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary"
      >
        <ArrowLeft className="size-4" aria-hidden /> {t("กลับไปเข้าสู่ระบบ")}
      </Link>
      <span className="mb-5 grid size-14 place-items-center rounded-2xl bg-violet-100 text-primary">
        <KeyRound className="size-7" aria-hidden />
      </span>
      <h1 id="forgot-title" className="text-2xl font-bold text-foreground sm:text-3xl">
        {t("ลืมรหัสผ่าน")}
      </h1>
      <p className="mt-2 text-muted-foreground">
        {sentTo ? (
          <>
            {t("กรอกรหัส 6 หลักที่ส่งไปยัง")} <span className="break-all font-semibold text-foreground">{sentTo}</span>{" "}
            {t("แล้วตั้งรหัสผ่านใหม่")}
          </>
        ) : (
          t("กรอกเบอร์มือถือของบัญชี เราจะส่งรหัสไปที่อีเมลที่ยืนยันไว้")
        )}
      </p>

      {!sentTo ? (
        <form
          noValidate
          className="mt-8 space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            sendCode();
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
          {errors.form && (
            <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-destructive">
              {tm(errors.form)}
            </p>
          )}
          <button type="submit" disabled={loading} className={btn}>
            {loading && <Loader2 className="size-5 animate-spin" aria-hidden />}
            {t("ส่งรหัสไปที่อีเมล")}
          </button>
        </form>
      ) : (
        <form
          noValidate
          className="mt-6 space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            reset();
          }}
        >
          {devCode && (
            <p className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900" role="status">
              <span className="font-semibold">{t("โหมดทดสอบ:")}</span> {t("ยังไม่ได้ส่งอีเมลจริง รหัสคือ")}{" "}
              <span className="font-mono text-base font-bold tracking-widest">{devCode}</span>
            </p>
          )}
          <div>
            <p className="mb-1.5 text-sm font-medium text-foreground">{t("รหัสยืนยัน")}</p>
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
          <Field id="password" label="รหัสผ่านใหม่" error={errors.password} hint={PASSWORD_HINT}>
            <PasswordInput id="password" value={password} onChange={setPassword} invalid={!!errors.password} autoComplete="new-password" />
          </Field>
          <Field id="confirm" label="ยืนยันรหัสผ่านใหม่" error={errors.confirm}>
            <PasswordInput id="confirm" value={confirm} onChange={setConfirm} invalid={!!errors.confirm} autoComplete="new-password" />
          </Field>
          {errors.form && (
            <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-destructive">
              {tm(errors.form)}
            </p>
          )}
          <button type="submit" disabled={loading} className={btn}>
            {loading && <Loader2 className="size-5 animate-spin" aria-hidden />}
            {t("ตั้งรหัสผ่านใหม่และเข้าสู่ระบบ")}
          </button>
          <p className="text-center text-sm text-muted-foreground">
            {t("ไม่ได้รับรหัส?")}{" "}
            {cooldown > 0 ? (
              <span className="tabular-nums">{t("ขอใหม่ได้ใน {n} วินาที", { n: cooldown })}</span>
            ) : (
              <button type="button" onClick={sendCode} disabled={loading} className="cursor-pointer font-semibold text-primary hover:underline disabled:opacity-50">
                {t("ส่งรหัสอีกครั้ง")}
              </button>
            )}
          </p>
        </form>
      )}
    </section>
  );
}
