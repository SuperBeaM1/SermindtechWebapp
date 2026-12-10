"use client";

import { useRef, useState } from "react";
import { CheckCircle2, Clock, Loader2, Upload } from "lucide-react";
import { useT } from "@/i18n/client";
import { useRefresh } from "@/lib/use-refresh";

export type PayPanelProps = {
  jobId: string;
  amount: number;
  qrSvg: string;
  bankName: string;
  accountNo: string;
  accountName: string;
  /** Latest slip for this job, if any. */
  slip: { status: "verified" | "pending_review" | "rejected"; note: string } | null;
};

/** Live payment: PromptPay QR for the exact amount, bank details, and slip upload. */
export function PayPanel({ jobId, amount, qrSvg, bankName, accountNo, accountName, slip }: PayPanelProps) {
  const { t, tm } = useT();
  const [refreshing, refresh] = useRefresh();
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const busy = sending || refreshing;
  const waiting = slip?.status === "pending_review";

  async function send() {
    if (!file) return setErr(t("เลือกรูปสลิปก่อน"));
    setSending(true);
    setErr("");
    const form = new FormData();
    form.append("file", file);
    const res = await fetch(`/api/jobs/${jobId}/slip`, { method: "POST", body: form }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    setSending(false);
    if (!res?.ok) return setErr(data?.error ?? "ส่งสลิปไม่สำเร็จ ลองอีกครั้ง");
    setFile(null);
    if (input.current) input.current.value = "";
    refresh();
  }

  if (waiting)
    return (
      <div role="status" className="space-y-2 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
        <p className="flex items-center gap-2 font-semibold">
          <Clock className="size-4" aria-hidden /> {t("ทีมงานกำลังตรวจสลิปของคุณ")}
        </p>
        <p>{t("เมื่อตรวจสอบเสร็จ ช่างจะได้รับแจ้งให้เริ่มงานทันที คุณไม่ต้องโอนซ้ำ")}</p>
      </div>
    );

  return (
    <div className="space-y-4">
      <p className="text-2xl font-bold text-primary">
        {amount.toLocaleString("en-US")} {t("บาท")}
      </p>
      <div className="rounded-xl border border-border bg-white p-3">
        <div className="mx-auto w-52 max-w-full [&_svg]:h-auto [&_svg]:w-full" role="img" aria-label={t("QR พร้อมเพย์สำหรับชำระเงิน")} dangerouslySetInnerHTML={{ __html: qrSvg }} />
        <p className="mt-2 text-center text-xs text-muted-foreground">{t("สแกนด้วยแอปธนาคาร หรือจับภาพหน้าจอ QR แล้วเปิดจากแอปธนาคาร ยอดจะถูกกรอกให้อัตโนมัติ")}</p>
      </div>
      <dl className="space-y-1 rounded-xl bg-muted/60 px-3 py-2 text-sm">
        <div className="flex justify-between gap-3">
          <dt className="text-muted-foreground">{t("ธนาคาร")}</dt>
          <dd className="font-medium text-foreground">{bankName}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-muted-foreground">{t("เลขบัญชี")}</dt>
          <dd className="select-all font-medium tabular-nums text-foreground">{accountNo}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-muted-foreground">{t("ชื่อบัญชี")}</dt>
          <dd className="text-right font-medium text-foreground">{accountName}</dd>
        </div>
      </dl>
      <div className="space-y-2">
        <label htmlFor="slip-file" className="text-sm font-medium text-foreground">
          {t("แนบสลิปหลังโอนเงิน")}
        </label>
        <input
          ref={input}
          id="slip-file"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          className="block w-full text-sm file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-muted file:px-3 file:py-2 file:text-sm file:font-medium"
        />
        <button
          type="button"
          disabled={busy || !file}
          onClick={send}
          className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-on-primary transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60"
        >
          {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Upload className="size-4" aria-hidden />}
          {t("ส่งสลิปเพื่อยืนยันการชำระเงิน")}
        </button>
        {err && (
          <p role="alert" className="text-sm text-destructive">
            {tm(err)}
          </p>
        )}
        {!err && slip?.status === "rejected" && (
          <p role="alert" className="text-sm text-destructive">
            {t("สลิปล่าสุดไม่ผ่าน")}: {tm(slip.note)}
          </p>
        )}
      </div>
      <p className="flex items-start gap-2 text-xs text-muted-foreground">
        <CheckCircle2 className="mt-0.5 size-3.5 shrink-0" aria-hidden />
        {t("เงินจะพักไว้ที่ระบบ และโอนให้ช่างเมื่อคุณยืนยันว่างานเสร็จ")}
      </p>
    </div>
  );
}
