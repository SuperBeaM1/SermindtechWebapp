"use client";

import { useState } from "react";
import { useRefresh } from "@/lib/use-refresh";
import { AlertTriangle, Loader2 } from "lucide-react";
import { useT } from "@/i18n/client";

const MIN = 10;
const MAX = 1000;

export function DisputeForm({ jobId }: { jobId: string }) {
  const { t, tm } = useT();
  const [refreshing, refresh] = useRefresh();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [sending, setBusy] = useState(false);
  const busy = sending || refreshing;
  const [err, setErr] = useState("");

  if (!open)
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-semibold text-amber-800 hover:bg-amber-50 focus-visible:outline-2 focus-visible:outline-primary"
      >
        <AlertTriangle className="size-4" aria-hidden />{" "}{t("แจ้งปัญหา / ขอคืนเงิน")}
      </button>
    );

  const len = reason.trim().length;
  return (
    <form
      className="space-y-2"
      onSubmit={async (e) => {
        e.preventDefault();
        if (len < MIN) return setErr(`อธิบายปัญหาอย่างน้อย ${MIN} ตัวอักษร`);
        if (!confirm(t("ส่งเรื่องให้แอดมินตัดสิน? เงินจะพักไว้จนกว่าแอดมินตัดสิน"))) return;
        setBusy(true);
        setErr("");
        const res = await fetch(`/api/jobs/${jobId}/dispute`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reason }),
        }).catch(() => null);
        const data = await res?.json().catch(() => ({}));
        setBusy(false);
        if (!res?.ok) return setErr(data?.error ?? "ส่งไม่สำเร็จ ลองอีกครั้ง");
        refresh();
      }}
    >
      <label htmlFor="dispute-reason" className="text-sm font-medium text-foreground">
        {t("เกิดปัญหาอะไร")}
      </label>
      <textarea
        id="dispute-reason"
        rows={4}
        maxLength={MAX}
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        aria-invalid={!!err}
        aria-describedby="dispute-help"
        placeholder={t("เช่น ช่างไม่มาตามนัด, งานไม่เสร็จตามที่ตกลง")}
        className="w-full rounded-xl border border-border bg-card px-3 py-2 text-base text-foreground placeholder:text-slate-400 focus:border-primary focus:outline-none focus:ring-4 focus:ring-violet-100"
      />
      <p id="dispute-help" className="text-xs text-muted-foreground">
        {t("แอดมินจะอ่านรายละเอียดและแชทของงานนี้ แล้วตัดสินว่าจะคืนเงินลูกค้าหรือจ่ายเงินช่าง")} · {len}/{MAX}
      </p>
      {err && (
        <p role="alert" className="text-sm text-destructive">
          {tm(err)}
        </p>
      )}
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={busy}
          className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl bg-amber-600 px-4 text-sm font-semibold text-white hover:bg-amber-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600 disabled:opacity-60"
        >
          {busy && <Loader2 className="size-4 animate-spin" aria-hidden />}
          {t("ส่งเรื่องให้แอดมิน")}
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="h-10 cursor-pointer rounded-xl px-4 text-sm font-semibold text-muted-foreground hover:bg-muted"
        >
          {t("ยกเลิก")}
        </button>
      </div>
    </form>
  );
}
