"use client";

import Link from "next/link";
import { useState } from "react";
import { CheckCircle2, Loader2, PhoneCall } from "lucide-react";
import { Field, badCls, inputCls, okCls } from "@/components/TechnicianFields";
import { CONSULT_DESC_MAX, RESPONSE_TARGET_MIN, validateConsult } from "@/lib/consult";
import { OPEN_CATEGORIES } from "@/lib/dispatch";
import { useT } from "@/i18n/client";

const ctl = (err?: string) => ({ "aria-invalid": !!err, className: `${inputCls} ${err ? badCls : okCls}` });

/** Guest consult: name, phone and a short description. No account needed. */
export function ConsultForm() {
  const { t, tm } = useT();
  const [form, setForm] = useState({ name: "", phone: "", category: OPEN_CATEGORIES[0], description: "", website: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [fail, setFail] = useState("");
  const [sent, setSent] = useState(false);
  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setFail("");
    const local = validateConsult(form).errors;
    setErrors(local);
    if (Object.keys(local).length) return;
    setBusy(true);
    try {
      const res = await fetch("/api/consults", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(form) });
      const body = await res.json().catch(() => ({}));
      if (res.ok) setSent(true);
      else {
        setErrors(body.errors ?? {});
        setFail(body.error ?? "ส่งไม่สำเร็จ กรุณาลองใหม่");
      }
    } catch {
      setFail("ส่งไม่สำเร็จ กรุณาลองใหม่");
    } finally {
      setBusy(false);
    }
  }

  if (sent)
    return (
      <div role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-emerald-900">
        <CheckCircle2 className="size-8 text-emerald-600" aria-hidden />
        <h2 className="mt-3 text-xl font-bold">{t("ได้รับข้อมูลแล้ว")}</h2>
        <p className="mt-2">{t("แอดมินจะโทรกลับที่เบอร์ {phone} โดยเร็วที่สุด", { phone: form.phone })}</p>
        <p className="mt-2 text-sm">{t("เมื่อตกลงราคาแล้ว แอดมินจะช่วยลงทะเบียนให้ เพื่อติดตามงานและชำระเงินในเว็บ")}</p>
      </div>
    );

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <Field id="name" label="ชื่อ" error={errors.name}>
        <input id="name" autoComplete="name" value={form.name} onChange={(e) => set("name", e.target.value)} {...ctl(errors.name)} />
      </Field>
      <Field id="phone" label="เบอร์โทรที่ให้แอดมินโทรกลับ" error={errors.phone}>
        <input id="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="08x-xxx-xxxx" value={form.phone} onChange={(e) => set("phone", e.target.value)} {...ctl(errors.phone)} />
      </Field>
      <Field id="category" label="ประเภทงาน" error={errors.category}>
        <select id="category" value={form.category} onChange={(e) => set("category", e.target.value)} {...ctl(errors.category)}>
          {OPEN_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {t(c)}
            </option>
          ))}
        </select>
      </Field>
      <Field id="description" label="เล่าอาการหรือสิ่งที่อยากให้ช่วย" error={errors.description}>
        <textarea
          id="description"
          rows={5}
          maxLength={CONSULT_DESC_MAX}
          placeholder={t("เช่น โน้ตบุ๊กเปิดไม่ติด มีไฟกะพริบ")}
          value={form.description}
          onChange={(e) => set("description", e.target.value)}
          {...ctl(errors.description)}
          className={`${ctl(errors.description).className} h-auto py-3`}
        />
      </Field>
      {/* Hidden from people; bots tend to fill it. */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" value={form.website} onChange={(e) => set("website", e.target.value)} />
      {fail && (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {tm(fail)}
        </p>
      )}
      <button
        type="submit"
        disabled={busy}
        className="btn-brand inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-5 font-semibold text-white disabled:opacity-60"
      >
        {busy ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <PhoneCall className="size-5" aria-hidden />}
        {t("ส่งให้แอดมินโทรกลับ")}
      </button>
      <p className="text-center text-sm text-muted-foreground">
        {t("แอดมินตั้งเป้าติดต่อกลับภายใน {n} นาทีในเวลาทำการ", { n: RESPONSE_TARGET_MIN })}
      </p>
      <p className="text-center text-sm text-muted-foreground">
        {t("มีบัญชีแล้ว?")}{" "}
        <Link href="/login" className="font-semibold text-primary hover:underline">
          {t("เข้าสู่ระบบเพื่อแจ้งซ่อมพร้อมรูปและหมุด")}
        </Link>
      </p>
    </form>
  );
}
