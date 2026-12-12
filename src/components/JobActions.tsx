"use client";

import { useRefresh } from "@/lib/use-refresh";
import { useState } from "react";
import { Loader2, Send, Star } from "lucide-react";
import { Field, badCls, inputCls, okCls } from "./TechnicianFields";
import { useT } from "@/i18n/client";

async function post(url: string, body?: unknown, method = "POST") {
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, error: data.error as string | undefined, field: data.field as string | undefined };
}

const primaryBtn =
  "inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-xl btn-brand px-5 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60";

export function OfferForm({
  jobId,
  budgetMin,
  budgetMax,
  initial,
  onDone,
}: {
  jobId: string;
  budgetMin: number;
  budgetMax: number;
  /** When set, the form edits an existing offer (PATCH). */
  initial?: { price: number; message: string };
  onDone?: () => void;
}) {
  const { t, tm } = useT();
  const [refreshing, refresh] = useRefresh();
  const [price, setPrice] = useState(initial ? String(initial.price) : "");
  const [message, setMessage] = useState(initial?.message ?? "");
  const [err, setErr] = useState<{ field?: string; msg: string } | null>(null);
  const [sending, setBusy] = useState(false);
  const busy = sending || refreshing;

  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const n = Number(price);
        if (!Number.isInteger(n) || n <= 0) return setErr({ field: "price", msg: "กรอกราคาเป็นจำนวนเต็ม (บาท)" });
        setBusy(true);
        const r = await post(`/api/jobs/${jobId}/offers`, { price: n, message }, initial ? "PATCH" : "POST");
        setBusy(false);
        if (!r.ok) return setErr({ field: r.field, msg: r.error ?? "ส่งไม่สำเร็จ" });
        onDone?.();
        refresh();
      }}
    >
      <Field
        id="price"
        label={t("ราคาที่เสนอ (บาท)")}
        error={err?.field === "price" ? err.msg : undefined}
        hint={t("งบลูกค้า {a}–{b} บาท", { a: budgetMin.toLocaleString("en-US"), b: budgetMax.toLocaleString("en-US") })}
      >
        <input
          id="price"
          type="number"
          inputMode="numeric"
          min={1}
          value={price}
          onChange={(e) => {
            setPrice(e.target.value);
            setErr(null);
          }}
          aria-invalid={err?.field === "price"}
          className={`${inputCls} ${err?.field === "price" ? badCls : okCls}`}
        />
      </Field>
      <Field id="message" label={t("ข้อความถึงลูกค้า")} optional error={err?.field === "message" ? err.msg : undefined}>
        <textarea
          id="message"
          rows={3}
          maxLength={500}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={t("เช่น เข้าได้ภายใน 1 ชม. มีอะไหล่ติดรถ")}
          className={`w-full rounded-xl border bg-card px-4 py-3 text-base text-foreground placeholder:text-slate-400 focus:outline-none focus:ring-4 ${okCls}`}
        />
      </Field>
      {err && !err.field && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-destructive">
          {tm(err.msg)}
        </p>
      )}
      <button type="submit" disabled={busy} className={`${primaryBtn} w-full`}>
        {busy ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <Send className="size-5" aria-hidden />}
        {initial ? t("บันทึกข้อเสนอ") : t("ส่งข้อเสนอ")}
      </button>
    </form>
  );
}

export function AcceptOfferButton({
  offerId,
  name,
  label,
  confirmText,
}: {
  offerId: string;
  name: string;
  label?: string;
  confirmText?: string;
}) {
  const { t, tm } = useT();
  const [refreshing, refresh] = useRefresh();
  const [sending, setBusy] = useState(false);
  const busy = sending || refreshing;
  const [err, setErr] = useState("");
  return (
    <div>
      <button
        type="button"
        disabled={busy}
        onClick={async () => {
          if (!confirm(confirmText ?? t("เลือก {name} ทำงานนี้? ข้อเสนออื่นจะถูกปฏิเสธ", { name }))) return;
          setBusy(true);
          const r = await post(`/api/offers/${offerId}/accept`);
          setBusy(false);
          if (!r.ok) return setErr(r.error ?? "ไม่สำเร็จ");
          refresh();
        }}
        className={`${primaryBtn} h-11 w-full sm:w-auto`}
      >
        {busy && <Loader2 className="size-4 animate-spin" aria-hidden />}
        {label ?? t("เลือกช่างคนนี้")}
      </button>
      {err && (
        <p role="alert" className="mt-1.5 text-sm text-destructive">
          {tm(err)}
        </p>
      )}
    </div>
  );
}

export function JobStatusButton({ jobId, to }: { jobId: string; to: "cancelled" | "completed" }) {
  const { t } = useT();
  const [refreshing, refresh] = useRefresh();
  const [sending, setBusy] = useState(false);
  const busy = sending || refreshing;
  const label = to === "completed" ? t("ยืนยันว่างานเสร็จแล้ว") : t("ยกเลิกงาน");
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        if (!confirm(to === "completed" ? t("ยืนยันว่าช่างทำงานเสร็จแล้ว?") : t("ยกเลิกงานนี้?"))) return;
        setBusy(true);
        const r = await post(`/api/jobs/${jobId}/status`, { to });
        setBusy(false);
        if (!r.ok) return alert(r.error ?? t("ไม่สำเร็จ"));
        refresh();
      }}
      className={
        to === "completed"
          ? `${primaryBtn} w-full sm:w-auto`
          : "inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border border-border bg-card px-5 text-sm font-semibold text-destructive transition-colors hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-destructive disabled:opacity-60"
      }
    >
      {busy && <Loader2 className="size-4 animate-spin" aria-hidden />}
      {label}
    </button>
  );
}

export function ReviewForm({ jobId, techName }: { jobId: string; techName: string }) {
  const { t, tm } = useT();
  const [refreshing, refresh] = useRefresh();
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState("");
  const [err, setErr] = useState("");
  const [sending, setBusy] = useState(false);
  const busy = sending || refreshing;
  const labels = ["", t("แย่"), t("พอใช้"), t("ดี"), t("ดีมาก"), t("ยอดเยี่ยม")];
  const shown = hover || rating;

  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!rating) return setErr("เลือกคะแนน 1–5 ดาว");
        setBusy(true);
        const r = await post(`/api/jobs/${jobId}/review`, { rating, comment });
        setBusy(false);
        if (!r.ok) return setErr(r.error ?? "ส่งไม่สำเร็จ");
        refresh();
      }}
    >
      <fieldset>
        <legend className="text-sm font-medium text-foreground">{t("ให้คะแนน")}{" "}{techName}</legend>
        <div className="mt-2 flex items-center gap-1" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((i) => (
            <button
              key={i}
              type="button"
              aria-label={t("{n} ดาว", { n: i })}
              aria-pressed={rating === i}
              onClick={() => {
                setRating(i);
                setErr("");
              }}
              onMouseEnter={() => setHover(i)}
              className="grid size-11 cursor-pointer place-items-center rounded-lg focus-visible:outline-2 focus-visible:outline-primary"
            >
              <Star
                className={`size-8 transition-colors ${i <= shown ? "fill-amber-400 text-amber-400" : "fill-slate-200 text-slate-200"}`}
                aria-hidden
              />
            </button>
          ))}
          <span className="ml-2 text-sm font-medium text-muted-foreground" aria-live="polite">
            {labels[shown]}
          </span>
        </div>
      </fieldset>
      <Field id="comment" label={t("ความเห็น")} optional>
        <textarea
          id="comment"
          rows={3}
          maxLength={500}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder={t("เช่น มาตรงเวลา ทำงานเรียบร้อย อธิบายปัญหาชัดเจน")}
          className={`w-full rounded-xl border bg-card px-4 py-3 text-base text-foreground placeholder:text-slate-400 focus:outline-none focus:ring-4 ${okCls}`}
        />
      </Field>
      {err && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-destructive">
          {tm(err)}
        </p>
      )}
      <button type="submit" disabled={busy} className={`${primaryBtn} w-full`}>
        {busy && <Loader2 className="size-5 animate-spin" aria-hidden />}
        {t("ส่งรีวิว")}
      </button>
    </form>
  );
}

export function MyOfferPanel({
  jobId,
  budgetMin,
  budgetMax,
  price,
  message,
}: {
  jobId: string;
  budgetMin: number;
  budgetMax: number;
  price: number;
  message: string;
}) {
  const { t, tm } = useT();
  const [refreshing, refresh] = useRefresh();
  const [editing, setEditing] = useState(false);
  const [sending, setBusy] = useState(false);
  const busy = sending || refreshing;
  const [err, setErr] = useState("");
  if (editing)
    return (
      <div className="space-y-3">
        <OfferForm jobId={jobId} budgetMin={budgetMin} budgetMax={budgetMax} initial={{ price, message }} onDone={() => setEditing(false)} />
        <button type="button" onClick={() => setEditing(false)} className="w-full cursor-pointer text-sm font-semibold text-muted-foreground hover:text-foreground">
          {t("ยกเลิกการแก้ไข")}
        </button>
      </div>
    );
  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        onClick={() => setEditing(true)}
        className="inline-flex h-10 cursor-pointer items-center rounded-xl border border-border bg-card px-4 text-sm font-semibold text-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-primary"
      >
        {t("แก้ไขข้อเสนอ")}
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={async () => {
          if (!confirm(t("ถอนข้อเสนอนี้? ลูกค้าจะไม่เห็นข้อเสนอของคุณอีก"))) return;
          setBusy(true);
          const r = await post(`/api/jobs/${jobId}/offers`, undefined, "DELETE");
          setBusy(false);
          if (!r.ok) return setErr(r.error ?? "ถอนไม่สำเร็จ");
          refresh();
        }}
        className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-semibold text-destructive hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-destructive disabled:opacity-60"
      >
        {busy && <Loader2 className="size-4 animate-spin" aria-hidden />}
        {t("ถอนข้อเสนอ")}
      </button>
      {err && (
        <p role="alert" className="w-full text-sm text-destructive">
          {tm(err)}
        </p>
      )}
    </div>
  );
}
