"use client";

import { useState } from "react";
import { ActionButton } from "./ActionButton";
import { useT } from "@/i18n/client";

export function AdminDisputeActions({ jobId, refundLabel, releaseLabel }: { jobId: string; refundLabel: string; releaseLabel: string }) {
  const { t } = useT();
  const [note, setNote] = useState("");
  return (
    <div className="mt-3 space-y-2">
      <label htmlFor={`dnote-${jobId}`} className="sr-only">
        {t("เหตุผลการตัดสิน")}
      </label>
      <input
        id={`dnote-${jobId}`}
        value={note}
        maxLength={300}
        onChange={(e) => setNote(e.target.value)}
        placeholder={t("เหตุผลการตัดสิน (ทั้งสองฝ่ายจะเห็น)")}
        className="h-10 w-full rounded-lg border border-border bg-card px-3 text-sm focus:border-primary focus:outline-none focus:ring-4 focus:ring-violet-100"
      />
      <div className="flex flex-wrap gap-2">
        <ActionButton
          url={`/api/admin/disputes/${jobId}`}
          body={{ decision: "refund", note }}
          label={refundLabel}
          variant="danger"
          size="sm"
          confirmText={t("คืนเงินให้ลูกค้าและยกเลิกงาน? ย้อนกลับไม่ได้")}
        />
        <ActionButton
          url={`/api/admin/disputes/${jobId}`}
          body={{ decision: "release", note }}
          label={releaseLabel}
          variant="success"
          size="sm"
          confirmText={t("จ่ายเงินให้ช่างและปิดงาน? ย้อนกลับไม่ได้")}
        />
      </div>
    </div>
  );
}
