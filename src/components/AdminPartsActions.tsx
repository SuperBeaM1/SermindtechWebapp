"use client";

import { useState } from "react";
import { ActionButton } from "./ActionButton";
import { useT } from "@/i18n/client";

/** Admin marks held parts money as spent: parts bought, bill in the customer's name. */
export function AdminPartsActions({ id, max }: { id: string; max: number }) {
  const { t } = useT();
  const [note, setNote] = useState("");
  return (
    <div className="mt-3 flex flex-wrap items-end gap-2">
      <label className="min-w-0 flex-1 text-sm">
        <span className="mb-1 block text-muted-foreground">{t("หมายเหตุ เช่น ร้านที่ซื้อ เลขบิล (ไม่บังคับ)")}</span>
        <input
          value={note}
          maxLength={max}
          onChange={(e) => setNote(e.target.value)}
          className="w-full rounded-lg border border-border bg-background px-3 py-2"
        />
      </label>
      <ActionButton
        url={`/api/admin/parts/${id}`}
        method="PATCH"
        body={{ note }}
        label={t("ซื้ออะไหล่และออกบิลแล้ว")}
        confirmText={t("ยืนยันว่าซื้ออะไหล่และออกบิลในชื่อลูกค้าแล้ว?")}
      />
    </div>
  );
}
