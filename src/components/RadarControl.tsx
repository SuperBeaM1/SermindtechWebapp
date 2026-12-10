"use client";
import { useT } from "@/i18n/client";

import { useOptimistic, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Loader2, LocateFixed, X } from "lucide-react";

const RADII = [5, 10, 25, 50];

export function RadarControl({ active, km }: { active: boolean; km: number }) {
  const { t, tm } = useT();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [pending, start] = useTransition();
  const [shownKm, setShownKm] = useOptimistic(km);

  const push = (next: Record<string, string | null>) => {
    const q = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(next)) {
      if (v === null) q.delete(k);
      else q.set(k, v);
    }
    start(() => {
      if (next.km) setShownKm(Number(next.km));
      router.push(`${pathname}?${q.toString()}`);
    });
  };

  const locate = (radius: number) => {
    setErr("");
    if (!navigator.geolocation) return setErr("เบราว์เซอร์นี้ไม่รองรับการระบุตำแหน่ง");
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setBusy(false);
        push({ lat: pos.coords.latitude.toFixed(4), lng: pos.coords.longitude.toFixed(4), km: String(radius) });
      },
      () => {
        setBusy(false);
        setErr("ไม่ได้รับอนุญาตให้ใช้ตำแหน่ง");
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    );
  };

  return (
    <div className="mt-4 flex flex-wrap items-center gap-2">
      {!active ? (
        <button
          type="button"
          onClick={() => locate(km)}
          disabled={busy || pending}
          className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-semibold text-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-60"
        >
          {busy || pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <LocateFixed className="size-4 text-primary" aria-hidden />}
          {t("หางานใกล้ฉัน")}
        </button>
      ) : (
        <>
          <span className="text-sm text-muted-foreground">{t("รัศมี")}</span>
          {RADII.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => push({ km: String(r) })}
              aria-pressed={r === shownKm}
              className={`inline-flex min-h-10 cursor-pointer items-center rounded-lg px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-primary ${
                r === shownKm ? "bg-primary text-on-primary" : "border border-border bg-card text-foreground hover:bg-muted"
              }`}
            >
              {r}{" "}{t("กม.")}
              {r === shownKm && pending && <Loader2 className="ml-1.5 size-3.5 animate-spin" aria-hidden />}
            </button>
          ))}
          <button
            type="button"
            onClick={() => push({ lat: null, lng: null, km: null })}
            className="inline-flex min-h-10 cursor-pointer items-center gap-1 rounded-lg px-3 text-sm font-semibold text-muted-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-primary"
          >
            <X className="size-4" aria-hidden />
            {t("ปิดตำแหน่ง")}
          </button>
        </>
      )}
      {err && (
        <p role="alert" className="w-full text-sm text-destructive">
          {tm(err)}
        </p>
      )}
    </div>
  );
}
