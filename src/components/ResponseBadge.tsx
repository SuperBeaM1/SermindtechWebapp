"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Clock } from "lucide-react";
import { RESPONSE_TARGET_MIN, responseState } from "@/lib/consult";
import { useT } from "@/i18n/client";

/** First-reply timer against the 3-minute target. Ticks while waiting; frozen once answered. */
export function ResponseBadge({ createdAt, respondedAt }: { createdAt: string; respondedAt: string | null }) {
  const { t } = useT();
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const id = respondedAt ? undefined : setInterval(tick, 15_000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [respondedAt]);
  if (now === null) return null; // avoid a server/client clock mismatch on first render
  const s = responseState(createdAt, respondedAt, now);
  const tone = s.late ? "bg-red-50 text-red-700 ring-red-200" : "bg-emerald-50 text-emerald-700 ring-emerald-200";
  const label = s.done
    ? s.late
      ? t("ตอบช้า {n} นาที", { n: s.minutes })
      : t("ตอบภายใน {n} นาที", { n: RESPONSE_TARGET_MIN })
    : s.late
      ? t("รอนาน {n} นาที เกินเป้า", { n: s.minutes })
      : t("รอ {n} นาที", { n: s.minutes });
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${tone}`}>
      <Clock className="size-3.5" aria-hidden />
      {label}
    </span>
  );
}

/** Re-renders the server page on a timer, so new requests show up without a manual reload. */
export function AutoRefresh({ seconds = 30 }: { seconds?: number }) {
  const router = useRouter();
  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, seconds * 1000);
    return () => clearInterval(id);
  }, [router, seconds]);
  return null;
}
