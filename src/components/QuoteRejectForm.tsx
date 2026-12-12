"use client";

import { useState } from "react";
import { ActionButton } from "./ActionButton";
import { useT } from "@/i18n/client";

/** Lets the customer ask the admin for a different price or technician instead of paying. */
export function QuoteRejectForm({ jobId }: { jobId: string }) {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className="cursor-pointer text-sm font-semibold text-muted-foreground underline hover:text-foreground">
        {t("ขอให้แอดมินปรับราคาหรือเปลี่ยนช่าง")}
      </button>
    );
  return (
    <div className="space-y-2">
      <label htmlFor={`reject-${jobId}`} className="text-sm font-medium text-foreground">
        {t("บอกแอดมินว่าอยากให้ปรับอะไร")}
      </label>
      <textarea
        id={`reject-${jobId}`}
        rows={3}
        maxLength={500}
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        placeholder={t("เช่น ราคาสูงกว่างบที่มี หรืออยากได้ช่างที่ใกล้กว่า")}
        className="w-full rounded-xl border border-border bg-card px-4 py-3 text-sm focus:border-primary focus:outline-none focus:ring-4 focus:ring-violet-100"
      />
      <ActionButton url={`/api/jobs/${jobId}/quote`} method="DELETE" body={{ reason }} label={t("ส่งให้แอดมิน")} variant="outline" size="sm" />
    </div>
  );
}
