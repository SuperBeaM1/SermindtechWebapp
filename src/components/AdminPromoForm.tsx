"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { useRefresh } from "@/lib/use-refresh";
import { inputCls, okCls } from "@/components/TechnicianFields";
import { useT } from "@/i18n/client";

/** Promo end date for the center's share (20% until then, 30% after). */
export function AdminPromoForm({ promoUntil, ratePct }: { promoUntil: string | null; ratePct: number }) {
  const { t, tm } = useT();
  const [value, setValue] = useState(promoUntil ?? "");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [refreshing, refresh] = useRefresh();

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    const res = await fetch("/api/admin/settings", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ promoUntil: value }) });
    const body = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setMsg(body.error ?? "บันทึกไม่สำเร็จ");
    setMsg("บันทึกแล้ว");
    refresh();
  }

  return (
    <form onSubmit={save} className="rounded-2xl border border-border bg-card p-5 shadow-sm">
      <h2 className="font-semibold text-foreground">{t("ส่วนแบ่งของศูนย์")}</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {t("ศูนย์หักจากค่าแรงเท่านั้น 20% จนถึงวันหมดโปร หลังจากนั้น 30% สัดส่วนล็อกตอนลูกค้าจ่ายมัดจำ")}
      </p>
      <p className="mt-2 text-sm font-semibold text-foreground">{t("ตอนนี้หัก {n}%", { n: ratePct })}</p>
      <div className="mt-3 flex flex-wrap items-end gap-3">
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-foreground">{t("วันสุดท้ายของโปรโมชัน")}</span>
          <input type="date" value={value} onChange={(e) => setValue(e.target.value)} className={`${inputCls} ${okCls} w-48`} />
        </label>
        <button type="submit" disabled={busy || refreshing} className="btn-brand inline-flex min-h-12 items-center gap-2 rounded-xl px-5 font-semibold text-white disabled:opacity-60">
          {(busy || refreshing) && <Loader2 className="size-4 animate-spin" aria-hidden />}
          {t("บันทึก")}
        </button>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">{t("เว้นว่างแล้วบันทึก = จบโปรทันที")}</p>
      {msg && (
        <p role="status" className="mt-2 text-sm text-foreground">
          {tm(msg)}
        </p>
      )}
    </form>
  );
}
