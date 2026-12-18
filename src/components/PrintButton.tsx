"use client";

import { Printer } from "lucide-react";
import { useT } from "@/i18n/client";

/** Opens the browser print dialog, where the user can also save as PDF. */
export function PrintButton() {
  const { t } = useT();
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="brand-gradient inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl px-5 text-sm font-semibold text-white print:hidden"
    >
      <Printer className="size-4" aria-hidden />
      {t("พิมพ์ / บันทึกเป็น PDF")}
    </button>
  );
}
