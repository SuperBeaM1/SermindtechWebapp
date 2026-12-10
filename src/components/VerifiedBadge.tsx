import { BadgeCheck } from "lucide-react";
import { getI18n } from "@/i18n/server";

export async function VerifiedBadge({ size = "sm" }: { size?: "sm" | "md" }) {
  const { t } = await getI18n("app");
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full bg-sky-100 font-semibold text-sky-800 ${size === "md" ? "px-3 py-1 text-sm" : "px-2 py-0.5 text-xs"}`}
    >
      <BadgeCheck className={size === "md" ? "size-4" : "size-3.5"} aria-hidden />{" "}{t("ยืนยันตัวตนแล้ว")}
    </span>
  );
}
