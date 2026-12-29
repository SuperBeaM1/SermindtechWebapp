"use client";

import { useState } from "react";
import { ActionButton } from "./ActionButton";
import { useT } from "@/i18n/client";

/** The technician an admin picked accepts the job, or declines it and tells the admin why. */
export function TechOfferResponse({ jobId }: { jobId: string }) {
  const { t } = useT();
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState("");
  const url = `/api/jobs/${jobId}/tech-response`;
  if (!declining)
    return (
      <div className="grid gap-2 sm:grid-cols-2">
        <ActionButton url={url} body={{ accept: true }} label={t("รับงานนี้")} variant="success" confirmText={t("ยืนยันรับงานนี้? ราคาจะถูกส่งให้ลูกค้ายืนยัน")} />
        <button
          type="button"
          onClick={() => setDeclining(true)}
          className="inline-flex h-12 cursor-pointer items-center justify-center rounded-xl border border-border bg-card px-4 font-semibold text-destructive hover:bg-red-50"
        >
          {t("ปฏิเสธงาน")}
        </button>
      </div>
    );
  return (
    <div className="space-y-2">
      <label htmlFor={`tech-decline-${jobId}`} className="text-sm font-medium text-foreground">
        {t("บอกแอดมินว่าทำไมรับงานนี้ไม่ได้")}
      </label>
      <textarea
        id={`tech-decline-${jobId}`}
        rows={3}
        maxLength={500}
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        placeholder={t("เช่น ติดงานอื่นวันนั้น หรือไกลเกินไป")}
        className="w-full rounded-xl border border-border bg-card px-4 py-3 text-sm focus:border-primary focus:outline-none focus:ring-4 focus:ring-violet-100"
      />
      <div className="flex flex-wrap items-center gap-3">
        <ActionButton url={url} body={{ accept: false, reason }} label={t("ส่งให้แอดมิน")} variant="danger" size="sm" disabled={reason.trim().length < 5} />
        <button type="button" onClick={() => setDeclining(false)} className="cursor-pointer text-sm font-semibold text-muted-foreground underline hover:text-foreground">
          {t("ยกเลิก")}
        </button>
      </div>
    </div>
  );
}
