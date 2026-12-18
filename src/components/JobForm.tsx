"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Camera, ClipboardList, Crosshair, House, Loader2, MapPin, MessageCircle, PackageCheck, Phone, Truck, X, Zap, type LucideIcon } from "lucide-react";
import { Field, badCls, inputCls, okCls } from "./TechnicianFields";
import { useT } from "@/i18n/client";
import {
  JOB_CATEGORIES,
  baht,
  HANDOVERS,
  JOB_MODES,
  MAX_JOB_PHOTOS,
  MAX_PHOTO_BYTES,
  PHOTO_TYPES,
  REMOTE_CATEGORIES,
  validateJob,
  type Handover,
  type JobErrors,
  type JobInput,
  type JobMode,
} from "@/lib/jobs";
import { DISPATCH_MODE, OPEN_CATEGORIES, TRAVEL_BAHT_PER_KM, TRAVEL_FREE_KM, travelApplies, type ContactPref } from "@/lib/dispatch";

const CONTACTS: { key: ContactPref; icon: LucideIcon; label: string; hint: string }[] = [
  { key: "chat", icon: MessageCircle, label: "แชทในเว็บ", hint: "คุยกับแอดมินในหน้าคำขอนี้ มีประวัติการคุยเก็บไว้" },
  { key: "call", icon: Phone, label: "ให้แอดมินโทรกลับ", hint: "แอดมินโทรหาคุณที่เบอร์ในบัญชี" },
];

const HANDOVER_ICONS: Record<Handover, LucideIcon> = { onsite: House, pickup: Truck, dropoff: PackageCheck };

const ctl = (err?: string) => ({ "aria-invalid": !!err, className: `${inputCls} ${err ? badCls : okCls}` });

/** `modeArt` holds server-rendered pictures for the two job modes, so their code stays out of this client bundle. */
export function JobForm({
  initialMode,
  modeArt,
  phone,
  catalog = [],
}: {
  initialMode: JobMode;
  /** Active standard-price services; the customer may pick one for the chosen category. */
  catalog?: { id: string; category: string; name: string; price: number }[];
  modeArt?: Partial<Record<JobMode, React.ReactNode>>;
  /** Account phone, shown read-only for call-back requests. */
  phone?: string;
}) {
  const { t, tm } = useT();
  const router = useRouter();
  const [j, setJ] = useState<JobInput>({
    mode: initialMode,
    category: "",
    title: "",
    description: "",
    area: "",
    addressDetail: "",
    lat: null,
    lng: null,
    budgetMin: "",
    budgetMax: "",
    neededBy: "",
    handover: "onsite",
    contactPref: "chat",
    callTime: "",
    catalogServiceId: "",
  });
  const [photos, setPhotos] = useState<{ file: File; url: string }[]>([]);
  const [errors, setErrors] = useState<JobErrors & { form?: string }>({});
  const [locating, setLocating] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => () => photos.forEach((p) => URL.revokeObjectURL(p.url)), [photos]);

  const set = <K extends keyof JobInput>(k: K, v: JobInput[K]) => {
    setJ((x) => ({ ...x, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  function addPhotos(list: FileList | null) {
    if (!list) return;
    const next = [...photos];
    for (const f of Array.from(list)) {
      if (next.length >= MAX_JOB_PHOTOS) break;
      if (!PHOTO_TYPES.includes(f.type)) return setErrors((e) => ({ ...e, photos: "รองรับเฉพาะ JPG, PNG, WEBP" }));
      if (f.size > MAX_PHOTO_BYTES) return setErrors((e) => ({ ...e, photos: "รูปละไม่เกิน 5 MB" }));
      next.push({ file: f, url: URL.createObjectURL(f) });
    }
    setErrors((e) => ({ ...e, photos: undefined }));
    setPhotos(next);
  }

  function locate() {
    if (!navigator.geolocation) return setErrors((e) => ({ ...e, lat: "เบราว์เซอร์นี้ไม่รองรับการระบุตำแหน่ง" }));
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setJ((x) => ({ ...x, lat: +pos.coords.latitude.toFixed(6), lng: +pos.coords.longitude.toFixed(6) }));
        setErrors((e) => ({ ...e, lat: undefined }));
        setLocating(false);
      },
      () => {
        setErrors((e) => ({ ...e, lat: "ไม่ได้รับอนุญาตให้ใช้ตำแหน่ง กรอกที่อยู่แทนได้" }));
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  const remote = REMOTE_CATEGORIES.includes(j.category);
  const services = catalog.filter((c) => c.category === j.category);
  const needsPin = travelApplies(remote ? "onsite" : j.handover, j.category, REMOTE_CATEGORIES);

  async function submit() {
    const input: JobInput = { ...j, handover: remote ? "onsite" : j.handover };
    const errs = validateJob(input);
    setErrors(errs);
    if (Object.keys(errs).length) {
      document.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
      return;
    }
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append("data", JSON.stringify(input));
      photos.forEach((p) => fd.append("photos", p.file));
      const res = await fetch("/api/jobs", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setErrors({ ...(data.errors ?? {}), form: data.error });
        setSaving(false);
        return;
      }
      router.push(`/jobs/${data.id}?created=1`);
    } catch {
      setErrors({ form: "เชื่อมต่อไม่ได้ กรุณาลองใหม่" });
      setSaving(false);
    }
  }

  return (
    <form
      noValidate
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      {!DISPATCH_MODE && (
      <fieldset>
        <legend className="mb-2 text-sm font-medium text-foreground">{t("รูปแบบงาน")}</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {(Object.keys(JOB_MODES) as JobMode[]).map((m) => {
            const Icon = m === "express" ? Zap : ClipboardList;
            const on = j.mode === m;
            return (
              <label
                key={m}
                className={`flex cursor-pointer flex-col overflow-hidden rounded-xl border-2 transition-all duration-150 has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-violet-200 ${
                  on ? "border-primary bg-violet-50 shadow-md" : "border-border bg-card hover:-translate-y-0.5 hover:border-violet-300"
                }`}
              >
                <input type="radio" name="mode" className="sr-only" checked={on} onChange={() => set("mode", m)} />
                {modeArt?.[m]}
                <span className="flex gap-3 p-4">
                  <Icon className={`size-6 shrink-0 ${on ? "text-primary" : "text-muted-foreground"}`} aria-hidden />
                  <span>
                    <span className="block font-semibold text-foreground">{t(JOB_MODES[m].label)}</span>
                    <span className="block text-sm text-muted-foreground">{t(JOB_MODES[m].hint)}</span>
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>
      )}

      <Field id="category" label={t("ประเภทงาน")} error={errors.category}>
        <select
          id="category"
          value={j.category}
          onChange={(e) => {
            set("category", e.target.value);
            set("catalogServiceId", "");
          }}
          {...ctl(errors.category)}
        >
          <option value="">{t("เลือกประเภทงาน")}</option>
          {(DISPATCH_MODE ? OPEN_CATEGORIES : JOB_CATEGORIES).map((c) => (
            <option key={c} value={c}>
              {t(c)}
            </option>
          ))}
        </select>
      </Field>

      {DISPATCH_MODE && services.length > 0 && (
        <fieldset aria-describedby="service-hint">
          <legend className="mb-1 text-sm font-medium text-foreground">{t("บริการที่ต้องการ")}</legend>
          <p id="service-hint" className="mb-2 text-xs text-muted-foreground">
            {t("ราคากลาง ยังไม่รวมค่าเดินทาง แอดมินยืนยันราคาอีกครั้งก่อนคุณจ่ายเงิน")}
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {[...services, { id: "", name: "ไม่แน่ใจ / อาการอื่น", price: 0 }].map((s) => (
              <label
                key={s.id || "other"}
                className={`flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-xl border px-3 py-2 text-sm transition-colors ${
                  j.catalogServiceId === s.id ? "border-primary bg-violet-50 ring-2 ring-violet-100" : "border-border bg-card hover:bg-muted"
                }`}
              >
                <span className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="catalogServiceId"
                    value={s.id}
                    checked={j.catalogServiceId === s.id}
                    onChange={() => set("catalogServiceId", s.id)}
                    className="accent-primary"
                  />
                  <span className="text-foreground">{t(s.name)}</span>
                </span>
                {s.id && <span className="shrink-0 font-semibold tabular-nums text-primary">{baht(s.price, t)}</span>}
              </label>
            ))}
          </div>
          {errors.catalogServiceId && (
            <p role="alert" className="mt-1 text-sm text-destructive">
              {t(errors.catalogServiceId)}
            </p>
          )}
        </fieldset>
      )}

      {!remote && (
        <fieldset>
          <legend className="mb-2 text-sm font-medium text-foreground">{t("การรับ-ส่งของ")}</legend>
          <div className="grid gap-3">
            {(Object.keys(HANDOVERS) as Handover[]).map((h) => {
              const Icon = HANDOVER_ICONS[h];
              const on = j.handover === h;
              return (
                <label
                  key={h}
                  className={`flex cursor-pointer gap-3 rounded-xl border-2 p-4 transition-colors duration-150 has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-violet-200 ${
                    on ? "border-primary bg-violet-50" : "border-border bg-card hover:border-violet-300"
                  }`}
                >
                  <input type="radio" name="handover" className="sr-only" checked={on} onChange={() => set("handover", h)} />
                  <Icon className={`size-6 shrink-0 ${on ? "text-primary" : "text-muted-foreground"}`} aria-hidden />
                  <span>
                    <span className="block font-semibold text-foreground">{t(HANDOVERS[h].label)}</span>
                    <span className="mt-0.5 block text-sm text-muted-foreground">{t(HANDOVERS[h].hint)}</span>
                  </span>
                </label>
              );
            })}
          </div>
          {errors.handover && (
            <p role="alert" className="mt-1.5 text-sm text-destructive">
              {tm(errors.handover)}
            </p>
          )}
          {DISPATCH_MODE && needsPin && (
            <p className="mt-2 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
              {t("ฟรีค่าเดินทาง {free} กม. แรกจากช่าง เกินจากนั้นกิโลละ {rate} บาท แอดมินจะแจ้งราคารวมก่อนคุณจ่าย", {
                free: TRAVEL_FREE_KM,
                rate: TRAVEL_BAHT_PER_KM,
              })}
            </p>
          )}
        </fieldset>
      )}

      <Field id="title" label={t("หัวข้องาน")} error={errors.title}>
        <input
          id="title"
          value={j.title}
          maxLength={100}
          onChange={(e) => set("title", e.target.value)}
          placeholder={t("เช่น ไฟดับทั้งชั้น 2 เบรกเกอร์ตัด")}
          {...ctl(errors.title)}
        />
      </Field>

      <Field id="description" label={t(DISPATCH_MODE ? "อาการเบื้องต้น" : "รายละเอียดปัญหา")} error={errors.description} hint={`${j.description.length}/2000`}>
        <textarea
          id="description"
          rows={4}
          maxLength={2000}
          value={j.description}
          onChange={(e) => set("description", e.target.value)}
          placeholder={t("อาการ เกิดขึ้นตั้งแต่เมื่อไหร่ ลองทำอะไรไปแล้วบ้าง")}
          aria-invalid={!!errors.description}
          className={`w-full rounded-xl border bg-card px-4 py-3 text-base text-foreground placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-4 ${errors.description ? badCls : okCls}`}
        />
      </Field>

      <div>
        <p className="mb-1.5 text-sm font-medium text-foreground">
          {t("รูปถ่ายปัญหา")}{" "}<span className="font-normal text-muted-foreground">({t("ไม่บังคับ สูงสุด {n} รูป", { n: MAX_JOB_PHOTOS })})</span>
        </p>
        <div className="grid grid-cols-4 gap-2 sm:gap-3">
          {photos.map((p, i) => (
            <div key={p.url} className="relative aspect-square overflow-hidden rounded-xl border border-border bg-muted">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.url} alt={t("รูปที่ {n}", { n: i + 1 })} className="size-full object-cover" />
              <button
                type="button"
                onClick={() => setPhotos(photos.filter((_, k) => k !== i))}
                aria-label={t("ลบรูปที่ {n}", { n: i + 1 })}
                className="absolute right-1 top-1 grid size-8 cursor-pointer place-items-center rounded-full bg-black/60 text-white hover:bg-black/80"
              >
                <X className="size-4" aria-hidden />
              </button>
            </div>
          ))}
          {photos.length < MAX_JOB_PHOTOS && (
            <label className="grid aspect-square cursor-pointer place-items-center rounded-xl border-2 border-dashed border-violet-300 bg-card text-primary transition-colors hover:bg-violet-50 has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-violet-200">
              <span className="flex flex-col items-center gap-1 text-xs font-medium">
                <Camera className="size-6" aria-hidden />{" "}{t("เพิ่มรูป")}
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                capture="environment"
                multiple
                className="sr-only"
                onChange={(e) => {
                  addPhotos(e.target.files);
                  e.target.value = "";
                }}
              />
            </label>
          )}
        </div>
        {errors.photos && (
          <p role="alert" className="mt-1.5 text-sm text-destructive">
            {tm(errors.photos)}
          </p>
        )}
      </div>

      <fieldset className="space-y-4 rounded-2xl border border-border bg-card p-4 sm:p-5 [&>legend+*]:clear-both">
        {/* float-left keeps the legend inside the card instead of on its border */}
        <legend className="float-left mb-3 w-full text-base font-semibold text-foreground">
          {t("สถานที่")}
          {DISPATCH_MODE && needsPin && (
            <span className="ml-2 text-sm font-normal text-muted-foreground">({t("ต้องปักหมุด เพื่อคำนวณค่าเดินทาง")})</span>
          )}
        </legend>
        <Field id="area" label={t("เขต/อำเภอ, จังหวัด")} error={errors.area} hint={t(DISPATCH_MODE ? "แอดมินและช่างที่ได้รับงานเห็นส่วนนี้" : "ช่างทุกคนเห็นส่วนนี้")}>
          <input
            id="area"
            value={j.area}
            maxLength={120}
            onChange={(e) => set("area", e.target.value)}
            placeholder={t("เช่น บางนา, กรุงเทพฯ")}
            {...ctl(errors.area)}
          />
        </Field>
        <Field
          id="addressDetail"
          label={t("ที่อยู่ละเอียด")}
          optional
          error={errors.addressDetail}
          hint={t(DISPATCH_MODE ? "แสดงเฉพาะช่างที่ได้รับงานเท่านั้น" : "แสดงเฉพาะช่างที่คุณเลือกแล้วเท่านั้น")}
        >
          <input
            id="addressDetail"
            value={j.addressDetail}
            maxLength={300}
            onChange={(e) => set("addressDetail", e.target.value)}
            placeholder={t("บ้านเลขที่ ซอย หมู่บ้าน")}
            autoComplete="street-address"
            {...ctl(errors.addressDetail)}
          />
        </Field>
        <div>
          {j.lat !== null && j.lng !== null ? (
            <p className="flex min-h-11 flex-wrap items-center gap-2 text-sm text-success">
              <MapPin className="size-5" aria-hidden />
              {t("ปักหมุดแล้ว")}{" "}<span className="tabular-nums text-muted-foreground">({j.lat}, {j.lng})</span>
              <button
                type="button"
                onClick={() => setJ((x) => ({ ...x, lat: null, lng: null }))}
                className="cursor-pointer font-medium text-muted-foreground underline hover:text-foreground"
              >
                {t("ล้าง")}
              </button>
            </p>
          ) : (
            <button
              type="button"
              onClick={locate}
              disabled={locating}
              className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-semibold text-primary transition-colors hover:bg-violet-50 focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-60"
            >
              {locating ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Crosshair className="size-4" aria-hidden />}
              {t("ปักหมุดด้วยตำแหน่งปัจจุบัน (GPS)")}
            </button>
          )}
          {errors.lat && (
            <p role="alert" className="mt-1.5 text-sm text-destructive">
              {tm(errors.lat)}
            </p>
          )}
        </div>
      </fieldset>

      {DISPATCH_MODE && (
        <fieldset>
          <legend className="mb-2 text-sm font-medium text-foreground">{t("ช่องทางที่สะดวกให้แอดมินติดต่อ")}</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {CONTACTS.map(({ key, icon: Icon, label, hint }) => {
              const on = j.contactPref === key;
              return (
                <label
                  key={key}
                  className={`flex cursor-pointer gap-3 rounded-xl border-2 p-4 transition-colors duration-150 has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-violet-200 ${
                    on ? "border-primary bg-violet-50" : "border-border bg-card hover:border-violet-300"
                  }`}
                >
                  <input type="radio" name="contactPref" className="sr-only" checked={on} onChange={() => set("contactPref", key)} />
                  <Icon className={`size-6 shrink-0 ${on ? "text-primary" : "text-muted-foreground"}`} aria-hidden />
                  <span>
                    <span className="block font-semibold text-foreground">{t(label)}</span>
                    <span className="mt-0.5 block text-sm text-muted-foreground">{t(hint)}</span>
                  </span>
                </label>
              );
            })}
          </div>
          {errors.contactPref && (
            <p role="alert" className="mt-1.5 text-sm text-destructive">
              {tm(errors.contactPref)}
            </p>
          )}
          {j.contactPref === "call" && (
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field id="phone" label={t("เบอร์ที่แอดมินจะโทรหา")} hint={t("แก้ได้ที่หน้าบัญชี")}>
                <input id="phone" value={phone ?? ""} readOnly className={`${inputCls} ${okCls} bg-muted`} />
              </Field>
              <Field id="callTime" label={t("ช่วงเวลาที่สะดวก")} optional error={errors.callTime}>
                <input
                  id="callTime"
                  value={j.callTime}
                  maxLength={60}
                  onChange={(e) => set("callTime", e.target.value)}
                  placeholder={t("เช่น หลัง 18:00")}
                  {...ctl(errors.callTime)}
                />
              </Field>
            </div>
          )}
        </fieldset>
      )}

      {!DISPATCH_MODE && (
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="budgetMin" label={t("งบขั้นต่ำ (บาท)")} error={errors.budgetMin}>
          <input
            id="budgetMin"
            type="number"
            inputMode="numeric"
            min={0}
            value={j.budgetMin}
            onChange={(e) => set("budgetMin", e.target.value)}
            placeholder="500"
            {...ctl(errors.budgetMin)}
          />
        </Field>
        <Field id="budgetMax" label={t("งบสูงสุด (บาท)")} error={errors.budgetMax}>
          <input
            id="budgetMax"
            type="number"
            inputMode="numeric"
            min={0}
            value={j.budgetMax}
            onChange={(e) => set("budgetMax", e.target.value)}
            placeholder="1500"
            {...ctl(errors.budgetMax)}
          />
        </Field>
      </div>
      )}

      {j.mode === "project" && (
        <Field id="neededBy" label={t("ต้องการให้เสร็จภายใน")} optional error={errors.neededBy}>
          <input
            id="neededBy"
            type="date"
            min={new Date().toISOString().slice(0, 10)}
            value={j.neededBy}
            onChange={(e) => set("neededBy", e.target.value)}
            {...ctl(errors.neededBy)}
          />
        </Field>
      )}

      {errors.form && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-destructive">
          {tm(errors.form)}
        </p>
      )}

      <button
        type="submit"
        disabled={saving}
        className="inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl btn-brand font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60"
      >
        {saving && <Loader2 className="size-5 animate-spin" aria-hidden />}
        {DISPATCH_MODE ? t("ส่งคำขอ") : j.mode === "express" ? t("เรียกช่างด่วน") : t("ประกาศงาน")}
      </button>
    </form>
  );
}
