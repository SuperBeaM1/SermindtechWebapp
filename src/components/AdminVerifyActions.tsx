"use client";

import { useState } from "react";
import { ActionButton } from "./ActionButton";
import { useT } from "@/i18n/client";

export function AdminVerifyActions({ id }: { id: string }) {
  const { t } = useT();
  const [note, setNote] = useState("");
  return (
    <div className="mt-3 space-y-2">
      <label htmlFor={`note-${id}`} className="sr-only">
        {t("หมายเหตุถึงช่าง")}
      </label>
      <input
        id={`note-${id}`}
        value={note}
        maxLength={300}
        onChange={(e) => setNote(e.target.value)}
        placeholder={t("หมายเหตุ (แสดงให้ช่างเห็นเมื่อไม่ผ่าน)")}
        className="h-10 w-full rounded-lg border border-border bg-card px-3 text-sm focus:border-primary focus:outline-none focus:ring-4 focus:ring-violet-100"
      />
      <div className="flex flex-wrap gap-2">
        <ActionButton url={`/api/admin/verifications/${id}`} body={{ decision: "approve", note }} label={t("อนุมัติ")} variant="success" size="sm" />
        <ActionButton
          url={`/api/admin/verifications/${id}`}
          body={{ decision: "reject", note }}
          label={t("ไม่ผ่าน")}
          variant="danger"
          size="sm"
          confirmText={t("ปฏิเสธคำขอนี้?")}
        />
      </div>
    </div>
  );
}
