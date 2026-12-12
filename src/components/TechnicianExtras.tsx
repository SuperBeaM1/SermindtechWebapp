"use client";

import { useState } from "react";
import { Camera, Crosshair, Loader2, MapPin, Trash2, UserRound } from "lucide-react";
import { useT } from "@/i18n/client";
import { useRefresh } from "@/lib/use-refresh";

const btn =
  "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-semibold text-primary transition-colors hover:bg-violet-50 focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-60";

/** Profile photo and base location, used by admins when they assign work and price travel. */
export function TechnicianExtras({ baseLat, baseLng, photoUrl }: { baseLat: number | null; baseLng: number | null; photoUrl: string | null }) {
  const { t, tm } = useT();
  const [refreshing, refresh] = useRefresh();
  const [busy, setBusy] = useState<"" | "pin" | "photo">("");
  const [err, setErr] = useState("");

  async function call(kind: "pin" | "photo", url: string, init: RequestInit) {
    setBusy(kind);
    setErr("");
    const res = await fetch(url, init).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    setBusy("");
    if (!res?.ok) return setErr(data?.error ?? "บันทึกไม่สำเร็จ ลองอีกครั้ง");
    refresh();
  }

  function locate() {
    if (!navigator.geolocation) return setErr("เบราว์เซอร์นี้ไม่รองรับการระบุตำแหน่ง");
    setBusy("pin");
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        call("pin", "/api/profile/location", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        }),
      () => {
        setBusy("");
        setErr("ไม่ได้รับอนุญาตให้ใช้ตำแหน่ง");
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  const working = !!busy || refreshing;

  return (
    <section className="surface grid gap-6 rounded-2xl p-5 sm:grid-cols-2 sm:p-6">
      <div>
        <h2 className="font-semibold text-foreground">{t("รูปโปรไฟล์")}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{t("ลูกค้าเห็นรูปนี้เมื่อแอดมินมอบงานให้คุณ")}</p>
        <div className="mt-4 flex items-center gap-4">
          {photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photoUrl} alt={t("รูปโปรไฟล์")} className="size-20 rounded-full object-cover ring-2 ring-violet-200" />
          ) : (
            <span className="grid size-20 place-items-center rounded-full bg-muted text-muted-foreground">
              <UserRound className="size-9" aria-hidden />
            </span>
          )}
          <div className="flex flex-col gap-2">
            <label className={`${btn} ${working ? "pointer-events-none opacity-60" : ""}`}>
              {busy === "photo" ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Camera className="size-4" aria-hidden />}
              {photoUrl ? t("เปลี่ยนรูป") : t("อัปโหลดรูป")}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                disabled={working}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (!f) return;
                  const fd = new FormData();
                  fd.append("file", f);
                  call("photo", "/api/profile/photo", { method: "POST", body: fd });
                }}
              />
            </label>
            {photoUrl && (
              <button type="button" disabled={working} onClick={() => call("photo", "/api/profile/photo", { method: "DELETE" })} className={btn}>
                <Trash2 className="size-4" aria-hidden />
                {t("ลบรูป")}
              </button>
            )}
          </div>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">{t("JPG, PNG หรือ WEBP ไม่เกิน 2 MB")}</p>
      </div>

      <div>
        <h2 className="font-semibold text-foreground">{t("ตำแหน่งของฉัน (ใช้คิดค่าเดินทาง)")}</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {t("ระบบเก็บแบบหยาบประมาณ 100 เมตร และไม่แสดงให้ลูกค้าเห็น")}
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {baseLat !== null && baseLng !== null ? (
            <>
              <p className="flex min-h-11 items-center gap-2 text-sm text-success">
                <MapPin className="size-5" aria-hidden />
                {t("ปักหมุดแล้ว")}{" "}<span className="tabular-nums text-muted-foreground">({baseLat}, {baseLng})</span>
              </p>
              <button type="button" disabled={working} onClick={locate} className={btn}>
                <Crosshair className="size-4" aria-hidden />
                {t("อัปเดตตำแหน่ง")}
              </button>
              <button type="button" disabled={working} onClick={() => call("pin", "/api/profile/location", { method: "DELETE" })} className={btn}>
                <Trash2 className="size-4" aria-hidden />
                {t("ล้าง")}
              </button>
            </>
          ) : (
            <button type="button" disabled={working} onClick={locate} className={btn}>
              {busy === "pin" ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Crosshair className="size-4" aria-hidden />}
              {t("ใช้ตำแหน่งปัจจุบัน")}
            </button>
          )}
        </div>
      </div>

      {err && (
        <p role="alert" className="text-sm text-destructive sm:col-span-2">
          {tm(err)}
        </p>
      )}
    </section>
  );
}
