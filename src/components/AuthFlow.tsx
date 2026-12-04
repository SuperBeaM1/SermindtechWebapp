"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, Hammer, Home, Loader2, Mail, MessageSquareText, Smartphone } from "lucide-react";
import { OtpInput } from "./OtpInput";
import { Field, TechnicianFields, badCls, inputCls, okCls } from "./TechnicianFields";
import { emptyProfile, validateProfile, type ProfileErrors } from "@/lib/technician";

type Mode = "register" | "login";
type Role = "customer" | "technician";
type Errors = Partial<Record<"firstName" | "lastName" | "phone" | "email" | "terms" | "form", string>>;
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

const formatPhone = (v: string) => {
  const d = v.replace(/\D/g, "").slice(0, 10);
  if (d.length <= 3) return d;
  if (d.length <= 6) return `${d.slice(0, 3)}-${d.slice(3)}`;
  return `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}`;
};

const STEP_TITLES = ["ข้อมูลพื้นฐาน", "การศึกษา", "ทักษะและใบรับรอง"];

export function AuthFlow({ mode }: { mode: Mode }) {
  const router = useRouter();
  const [step, setStep] = useState<"form" | "otp">("form");
  const [role, setRole] = useState<Role>("customer");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [method, setMethod] = useState<"phone" | "email">("phone");
  const [code, setCode] = useState("");
  const [devCode, setDevCode] = useState<string | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [otpError, setOtpError] = useState("");
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [formStep, setFormStep] = useState<1 | 2 | 3>(1);
  const [profile, setProfile] = useState(emptyProfile);
  const [profileErrors, setProfileErrors] = useState<ProfileErrors>({});
  const [acceptTerms, setAcceptTerms] = useState(false);
  const isTechSignup = mode === "register" && role === "technician";
  const totalSteps = isTechSignup ? 3 : 1;

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const rawPhone = phone.replace(/\D/g, "");
  const cleanEmail = email.trim().toLowerCase();
  const byEmail = mode === "login" && method === "email";

  function validateBasic() {
    const next: Errors = {};
    if (mode === "register") {
      if (!firstName.trim()) next.firstName = "กรุณากรอกชื่อ";
      if (!lastName.trim()) next.lastName = "กรุณากรอกนามสกุล";
    }
    if (byEmail) {
      if (!EMAIL_RE.test(cleanEmail)) next.email = "กรุณากรอกอีเมลให้ถูกต้อง";
    } else if (!/^0[689]\d{8}$/.test(rawPhone)) next.phone = "กรุณากรอกเบอร์มือถือ 10 หลัก ขึ้นต้นด้วย 06, 08 หรือ 09";
    if (mode === "register" && cleanEmail && !EMAIL_RE.test(cleanEmail)) next.email = "รูปแบบอีเมลไม่ถูกต้อง";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function goTo(n: 1 | 2 | 3) {
    setFormStep(n);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function next() {
    if (formStep === 1) {
      if (!validateBasic()) return;
      if (isTechSignup) return goTo(2);
      return requestOtp();
    }
    const errs = validateProfile(profile, formStep);
    setProfileErrors(errs);
    if (Object.keys(errs).length) return;
    if (formStep === 2) return goTo(3);
    requestOtp();
  }

  async function requestOtp() {
    if (mode === "register" && !acceptTerms) {
      setErrors((e) => ({ ...e, terms: "กรุณายอมรับข้อตกลงการใช้งานและนโยบายความเป็นส่วนตัว" }));
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/request-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          byEmail
            ? { purpose: "login", email: cleanEmail }
            : {
                purpose: mode,
                phone: rawPhone,
                firstName,
                lastName,
                role,
                acceptTerms,
                ...(mode === "register" && cleanEmail ? { email: cleanEmail } : {}),
                ...(isTechSignup ? { technician: profile } : {}),
              },
        ),
      });
      const data = await res.json();
      if (!res.ok) {
        if (step === "otp") setOtpError(data.error);
        else if (data.profileErrors) {
          const pe = data.profileErrors as ProfileErrors;
          setProfileErrors(pe);
          goTo(Object.keys(validateProfile(profile, 2)).length ? 2 : 3);
        } else {
          setErrors({ [data.field ?? "form"]: data.error });
          if (data.field && data.field !== "terms") goTo(1);
        }
        return;
      }
      setDevCode(data.devCode ?? null);
      setCode("");
      setOtpError("");
      setCooldown(data.resendIn ?? 60);
      setStep("otp");
    } catch {
      setErrors({ form: "เชื่อมต่อไม่ได้ กรุณาลองใหม่" });
    } finally {
      setLoading(false);
    }
  }

  async function verify(value = code) {
    if (value.length !== 6 || loading) return;
    setLoading(true);
    setOtpError("");
    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(byEmail ? { email: cleanEmail, code: value } : { phone: rawPhone, code: value }),
      });
      const data = await res.json();
      if (!res.ok) {
        setOtpError(data.error);
        setCode("");
        setLoading(false);
        return;
      }
      router.replace("/dashboard");
      router.refresh();
    } catch {
      setOtpError("เชื่อมต่อไม่ได้ กรุณาลองใหม่");
      setLoading(false);
    }
  }

  if (step === "otp") {
    return (
      <section aria-labelledby="otp-title">
        <button
          type="button"
          onClick={() => {
            setStep("form");
            setFormStep(1);
            setOtpError("");
          }}
          className="-ml-2 mb-6 inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary"
        >
          <ArrowLeft className="size-4" aria-hidden /> {byEmail ? "เปลี่ยนอีเมล" : "เปลี่ยนเบอร์"}
        </button>
        <span className="mb-5 grid size-14 place-items-center rounded-2xl bg-violet-100 text-primary">
          <MessageSquareText className="size-7" aria-hidden />
        </span>
        <h1 id="otp-title" className="text-2xl font-bold text-foreground">
          ยืนยันรหัส OTP
        </h1>
        <p className="mt-2 text-muted-foreground">
          กรอกรหัส 6 หลักที่ส่งไปยัง <span className="break-all font-semibold text-foreground">{byEmail ? cleanEmail : formatPhone(rawPhone)}</span>
        </p>

        {devCode && (
          <div
            className="mt-6 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900"
            role="status"
          >
            <span className="font-semibold">โหมดทดสอบ:</span> ยังไม่ได้ส่ง{byEmail ? "อีเมล" : " SMS "}จริง รหัสของคุณคือ{" "}
            <button
              type="button"
              onClick={() => {
                setCode(devCode);
                verify(devCode);
              }}
              className="cursor-pointer rounded font-mono text-base font-bold tracking-widest underline decoration-dotted underline-offset-4 hover:text-amber-700"
              aria-label={`ใช้รหัส ${devCode.split("").join(" ")}`}
            >
              {devCode}
            </button>
          </div>
        )}

        <form
          className="mt-6"
          onSubmit={(e) => {
            e.preventDefault();
            verify();
          }}
        >
          <OtpInput
            value={code}
            disabled={loading}
            invalid={!!otpError}
            onChange={(v) => {
              setCode(v);
              if (otpError) setOtpError("");
              if (v.length === 6 && /^\d{6}$/.test(v)) verify(v);
            }}
          />
          <p className="mt-2 min-h-5 text-sm text-destructive" role="alert">
            {otpError}
          </p>
          <button
            type="submit"
            disabled={loading || code.length !== 6}
            className="mt-4 inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary font-semibold text-on-primary transition-colors duration-150 hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading && <Loader2 className="size-5 animate-spin" aria-hidden />}
            ยืนยัน
          </button>
        </form>
        <p className="mt-6 text-center text-sm text-muted-foreground">
          ไม่ได้รับรหัส?{" "}
          {cooldown > 0 ? (
            <span className="tabular-nums">ขอใหม่ได้ใน {cooldown} วินาที</span>
          ) : (
            <button
              type="button"
              onClick={requestOtp}
              disabled={loading}
              className="cursor-pointer font-semibold text-primary hover:underline disabled:opacity-50"
            >
              ส่งรหัสอีกครั้ง
            </button>
          )}
        </p>
      </section>
    );
  }

  const isRegister = mode === "register";

  return (
    <section aria-labelledby="auth-title">
      <h1 id="auth-title" className="text-2xl font-bold text-foreground sm:text-3xl">
        {isRegister ? "สมัครสมาชิก" : "เข้าสู่ระบบ"}
      </h1>
      <p className="mt-2 text-muted-foreground">
        {isRegister
          ? "ใช้เบอร์มือถือสมัครได้ทันที ไม่ต้องตั้งรหัสผ่าน"
          : "รับรหัส OTP ทางเบอร์มือถือ หรืออีเมลที่ยืนยันแล้ว"}
      </p>

      {totalSteps > 1 && (
        <ol className="mt-6 grid grid-cols-3 gap-2" aria-label="ขั้นตอนการสมัครช่าง">
          {STEP_TITLES.map((t, i) => {
            const n = i + 1;
            const state = n < formStep ? "done" : n === formStep ? "current" : "todo";
            return (
              <li key={t} aria-current={state === "current" ? "step" : undefined}>
                <span className={`block h-1.5 rounded-full ${state === "todo" ? "bg-muted" : "brand-gradient"}`} />
                <span
                  className={`mt-2 block text-xs ${state === "current" ? "font-semibold text-foreground" : "text-muted-foreground"}`}
                >
                  {n}. {t}
                </span>
              </li>
            );
          })}
        </ol>
      )}

      <form
        noValidate
        className="mt-8 space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          next();
        }}
      >
        {formStep > 1 && (
          <TechnicianFields
            step={formStep as 2 | 3}
            value={profile}
            onChange={(p) => {
              setProfile(p);
              if (Object.keys(profileErrors).length) setProfileErrors({});
            }}
            errors={profileErrors}
          />
        )}

        {formStep === 1 && isRegister && (
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium text-foreground">สมัครในฐานะ</legend>
            <div className="grid grid-cols-2 gap-3">
              {(
                [
                  { value: "customer", label: "ผู้ว่าจ้าง", sub: "หาช่าง / จ้างงาน", icon: Home },
                  { value: "technician", label: "ช่าง", sub: "รับงาน / หารายได้", icon: Hammer },
                ] as const
              ).map(({ value, label, sub, icon: Icon }) => (
                <label
                  key={value}
                  className={`flex cursor-pointer flex-col gap-1 rounded-xl border-2 p-4 transition-colors duration-150 has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-violet-200 ${
                    role === value ? "border-primary bg-violet-50" : "border-border bg-card hover:border-violet-300"
                  }`}
                >
                  <input
                    type="radio"
                    name="role"
                    value={value}
                    checked={role === value}
                    onChange={() => setRole(value)}
                    className="sr-only"
                  />
                  <Icon className={`size-6 ${role === value ? "text-primary" : "text-muted-foreground"}`} aria-hidden />
                  <span className="font-semibold text-foreground">{label}</span>
                  <span className="text-xs text-muted-foreground">{sub}</span>
                </label>
              ))}
            </div>
          </fieldset>
        )}

        {formStep === 1 && isRegister && (
          <div className="grid gap-5 sm:grid-cols-2">
            <Field id="firstName" label="ชื่อ" error={errors.firstName}>
              <input
                id="firstName"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                autoComplete="given-name"
                maxLength={60}
                placeholder="สมชาย"
                aria-invalid={!!errors.firstName}
                aria-describedby={errors.firstName ? "firstName-err" : undefined}
                className={`${inputCls} ${errors.firstName ? badCls : okCls}`}
              />
            </Field>
            <Field id="lastName" label="นามสกุล" error={errors.lastName}>
              <input
                id="lastName"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                autoComplete="family-name"
                maxLength={60}
                placeholder="ใจดี"
                aria-invalid={!!errors.lastName}
                aria-describedby={errors.lastName ? "lastName-err" : undefined}
                className={`${inputCls} ${errors.lastName ? badCls : okCls}`}
              />
            </Field>
          </div>
        )}

        {!isRegister && (
          <div role="tablist" aria-label="วิธีรับรหัส" className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1">
            {(
              [
                ["phone", "เบอร์มือถือ"],
                ["email", "อีเมล"],
              ] as const
            ).map(([k, l]) => (
              <button
                key={k}
                type="button"
                role="tab"
                aria-selected={method === k}
                onClick={() => {
                  setMethod(k);
                  setErrors({});
                }}
                className={`min-h-11 cursor-pointer rounded-lg text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-primary ${
                  method === k ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {l}
              </button>
            ))}
          </div>
        )}

        {formStep === 1 && byEmail && (
          <Field id="email" label="อีเมล" error={errors.email} hint="ใช้อีเมลที่ยืนยันแล้วในหน้าบัญชีของฉัน">
            <EmailInput value={email} onChange={setEmail} invalid={!!errors.email} />
          </Field>
        )}

        {formStep === 1 && !byEmail && (
          <Field id="phone" label="เบอร์มือถือ" error={errors.phone} hint="เราจะส่งรหัส OTP 6 หลักไปที่เบอร์นี้">
            <div className="relative">
              <Smartphone
                className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-slate-400"
                aria-hidden
              />
              <input
                id="phone"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                value={phone}
                onChange={(e) => setPhone(formatPhone(e.target.value))}
                placeholder="081-234-5678"
                aria-invalid={!!errors.phone}
                aria-describedby={errors.phone ? "phone-err" : undefined}
                className={`${inputCls} pl-12 tabular-nums tracking-wide ${errors.phone ? badCls : okCls}`}
              />
            </div>
          </Field>
        )}

        {isRegister && formStep === 1 && (
          <Field id="email" label="อีเมล (ไม่บังคับ)" error={errors.email} hint="ใช้รับใบเสร็จ กู้บัญชี และเข้าสู่ระบบด้วยอีเมลได้หลังยืนยัน">
            <EmailInput value={email} onChange={setEmail} invalid={!!errors.email} />
          </Field>
        )}

        {isRegister && formStep === totalSteps && (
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
                ฉันได้อ่านและยอมรับ{" "}
                <Link href="/terms" target="_blank" className="font-semibold text-primary underline-offset-2 hover:underline">
                  ข้อตกลงการใช้งาน
                </Link>{" "}
                และ{" "}
                <Link href="/privacy" target="_blank" className="font-semibold text-primary underline-offset-2 hover:underline">
                  นโยบายความเป็นส่วนตัว (PDPA)
                </Link>
                {isTechSignup && " รวมถึงยินยอมให้เก็บไฟล์ใบรับรองเพื่อแสดงในโปรไฟล์"}
              </span>
            </label>
            {errors.terms && (
              <p id="terms-err" role="alert" className="mt-1.5 text-sm text-destructive">
                {errors.terms}
              </p>
            )}
          </div>
        )}

        {errors.form && (
          <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-destructive">
            {errors.form}
          </p>
        )}

        <div className="flex gap-3">
          {formStep > 1 && (
            <button
              type="button"
              onClick={() => goTo((formStep - 1) as 1 | 2)}
              className="inline-flex h-12 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-border bg-card px-5 font-semibold text-foreground transition-colors duration-150 hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <ArrowLeft className="size-4" aria-hidden /> ย้อนกลับ
            </button>
          )}
          <button
            type="submit"
            disabled={loading}
            className="inline-flex h-12 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary font-semibold text-on-primary transition-colors duration-150 hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading && <Loader2 className="size-5 animate-spin" aria-hidden />}
            {formStep < totalSteps ? "ถัดไป" : "ขอรหัส OTP"}
          </button>
        </div>


      </form>

      <p className="mt-8 text-center text-sm text-muted-foreground">
        {isRegister ? "มีบัญชีอยู่แล้ว? " : "ยังไม่มีบัญชี? "}
        <Link
          href={isRegister ? "/login" : "/register"}
          className="font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-primary"
        >
          {isRegister ? "เข้าสู่ระบบ" : "สมัครสมาชิก"}
        </Link>
      </p>
    </section>
  );
}

function EmailInput({ value, onChange, invalid }: { value: string; onChange: (v: string) => void; invalid: boolean }) {
  return (
    <div className="relative">
      <Mail className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-slate-400" aria-hidden />
      <input
        id="email"
        type="email"
        inputMode="email"
        autoComplete="email"
        maxLength={254}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="you@example.com"
        aria-invalid={invalid}
        aria-describedby={invalid ? "email-err" : undefined}
        className={`${inputCls} pl-12 ${invalid ? badCls : okCls}`}
      />
    </div>
  );
}
