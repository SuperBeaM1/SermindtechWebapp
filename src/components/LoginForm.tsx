"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useT } from "@/i18n/client";
import { Loader2, LogIn, Smartphone } from "lucide-react";
import { formatPhone } from "./AuthFlow";
import { PasswordInput } from "./PasswordInput";
import { Field, badCls, inputCls, okCls } from "./TechnicianFields";

type Errors = Partial<Record<"phone" | "password" | "form", string>>;

/** variant "technician" is the technician sign-in: its own heading and links, same login API. */
export function LoginForm({ variant = "customer" }: { variant?: "customer" | "technician" }) {
  const tech = variant === "technician";
  const { t, tm } = useT();
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [loading, setLoading] = useState(false);
  const rawPhone = phone.replace(/\D/g, "");

  async function submit() {
    const next: Errors = {};
    if (!/^0[689]\d{8}$/.test(rawPhone)) next.phone = "กรุณากรอกเบอร์มือถือ 10 หลัก ขึ้นต้นด้วย 06, 08 หรือ 09";
    if (!password) next.password = "กรุณากรอกรหัสผ่าน";
    setErrors(next);
    if (Object.keys(next).length) return;

    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: rawPhone, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrors({ [data.field ?? "form"]: data.error ?? "เข้าสู่ระบบไม่สำเร็จ" });
        setLoading(false);
        return;
      }
      router.replace("/dashboard");
      router.refresh();
    } catch {
      setErrors({ form: "เชื่อมต่อไม่ได้ กรุณาลองใหม่" });
      setLoading(false);
    }
  }

  return (
    <section aria-labelledby="auth-title">
      <span className="brand-gradient grid size-12 place-items-center rounded-2xl text-white shadow-lg shadow-violet-300/50" aria-hidden>
        <LogIn className="size-6" />
      </span>
      <h1 id="auth-title" className="mt-5 text-2xl font-bold text-foreground sm:text-3xl">
        {tech ? t("เข้าสู่ระบบสำหรับช่าง") : t("เข้าสู่ระบบ")}
      </h1>
      <p className="mt-2 text-muted-foreground">{t("ใช้เบอร์มือถือและรหัสผ่านที่ตั้งไว้")}</p>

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
          <Field id="password" label="รหัสผ่าน" error={errors.password}>
            <PasswordInput id="password" value={password} onChange={setPassword} invalid={!!errors.password} autoComplete="current-password" />
          </Field>
          <div className="mt-2 text-right">
            <Link href="/forgot-password" className="text-sm font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-primary">
              {t("ลืมรหัสผ่าน?")}
            </Link>
          </div>
        </div>

        {errors.form && (
          <p role="alert" className="rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {tm(errors.form)}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl btn-brand font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading && <Loader2 className="size-5 animate-spin" aria-hidden />}
          {t("เข้าสู่ระบบ")}
        </button>
      </form>

      <p className="mt-8 rounded-xl bg-muted px-4 py-3 text-center text-sm text-muted-foreground">
        {t("ยังไม่มีบัญชี?")}{" "}
        <Link href={tech ? "/join" : "/register"} className="font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-primary">
          {tech ? t("สมัครเป็นช่าง") : t("ลงทะเบียน")}
        </Link>
      </p>
      <p className="mt-4 text-center text-sm text-muted-foreground">
        {tech ? t("เป็นผู้ใช้บริการ?") : t("เป็นช่าง?")}{" "}
        <Link href={tech ? "/login" : "/login/technician"} className="font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-primary">
          {tech ? t("เข้าสู่ระบบสำหรับผู้ใช้บริการ") : t("เข้าสู่ระบบสำหรับช่าง")}
        </Link>
      </p>
    </section>
  );
}
