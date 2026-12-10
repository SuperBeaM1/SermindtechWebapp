import { Star } from "lucide-react";
import type { Rating } from "@/lib/jobs-db";
import { getI18n } from "@/i18n/server";

export async function Stars({ value, size = "size-4" }: { value: number; size?: string }) {
  const { t } = await getI18n("app");
  return (
    <span className="inline-flex" role="img" aria-label={t("{n} จาก 5 ดาว", { n: value })}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          className={`${size} ${i <= Math.round(value) ? "fill-amber-400 text-amber-400" : "fill-slate-200 text-slate-200"}`}
          aria-hidden
        />
      ))}
    </span>
  );
}

export async function RatingSummary({ rating }: { rating: Rating }) {
  const { t } = await getI18n("app");
  if (!rating.count) return <span className="text-sm text-muted-foreground">{t("ยังไม่มีรีวิว")}</span>;
  return (
    <span className="inline-flex items-center gap-1.5 text-sm">
      <Stars value={rating.avg} />
      <span className="font-semibold text-foreground">{rating.avg.toFixed(1)}</span>
      <span className="text-muted-foreground">({t("{n} รีวิว", { n: rating.count })})</span>
    </span>
  );
}
