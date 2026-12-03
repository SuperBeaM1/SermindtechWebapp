import { Star } from "lucide-react";
import type { Rating } from "@/lib/jobs-db";

export function Stars({ value, size = "size-4" }: { value: number; size?: string }) {
  return (
    <span className="inline-flex" role="img" aria-label={`${value} จาก 5 ดาว`}>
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

export function RatingSummary({ rating }: { rating: Rating }) {
  if (!rating.count) return <span className="text-sm text-muted-foreground">ยังไม่มีรีวิว</span>;
  return (
    <span className="inline-flex items-center gap-1.5 text-sm">
      <Stars value={rating.avg} />
      <span className="font-semibold text-foreground">{rating.avg.toFixed(1)}</span>
      <span className="text-muted-foreground">({rating.count} รีวิว)</span>
    </span>
  );
}
