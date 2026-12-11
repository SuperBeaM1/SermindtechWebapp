"use client";

import { useEffect, useState } from "react";
import { Camera, Loader2, Send, X } from "lucide-react";
import { useRefresh } from "@/lib/use-refresh";
import { useT } from "@/i18n/client";
import { MAX_HANDOVER_BATCH, MAX_PHOTO_BYTES, PHOTO_TYPES } from "@/lib/jobs";

/** Take or pick photos of the item at the handover and send them to the job. `remaining` = photos still allowed for this job. */
export function HandoverUpload({ jobId, remaining }: { jobId: string; remaining: number }) {
  const { t, tm } = useT();
  const [refreshing, refresh] = useRefresh();
  const [photos, setPhotos] = useState<{ file: File; url: string }[]>([]);
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState("");
  const busy = sending || refreshing;
  const limit = Math.min(remaining, MAX_HANDOVER_BATCH);

  useEffect(() => () => photos.forEach((p) => URL.revokeObjectURL(p.url)), [photos]);

  function add(list: FileList | null) {
    if (!list) return;
    const next = [...photos];
    for (const f of Array.from(list)) {
      if (next.length >= limit) break;
      if (!PHOTO_TYPES.includes(f.type)) return setErr("รองรับเฉพาะ JPG, PNG, WEBP");
      if (f.size > MAX_PHOTO_BYTES) return setErr("รูปละไม่เกิน 5 MB");
      next.push({ file: f, url: URL.createObjectURL(f) });
    }
    setErr("");
    setPhotos(next);
  }

  async function send() {
    if (!photos.length) return setErr("เลือกรูปอย่างน้อย 1 รูป");
    setSending(true);
    setErr("");
    const fd = new FormData();
    photos.forEach((p) => fd.append("photos", p.file));
    fd.append("note", note);
    const res = await fetch(`/api/jobs/${jobId}/handover`, { method: "POST", body: fd }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    setSending(false);
    if (!res?.ok) return setErr(data?.error ?? "ส่งไม่สำเร็จ ลองอีกครั้ง");
    setPhotos([]);
    setNote("");
    refresh();
  }

  return (
    <div className="mt-4 space-y-3 border-t border-border pt-4">
      <div className="grid grid-cols-4 gap-2 sm:gap-3">
        {photos.map((p, i) => (
          <div key={p.url} className="relative aspect-square overflow-hidden rounded-xl border border-border bg-muted">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.url} alt={t("รูปที่ {n}", { n: i + 1 })} className="size-full object-cover" />
            <button
              type="button"
              onClick={() => setPhotos(photos.filter((_, k) => k !== i))}
              aria-label={t("ลบรูปที่ {n}", { n: i + 1 })}
              className="absolute right-1 top-1 grid size-8 cursor-pointer place-items-center rounded-full bg-black/60 text-white hover:bg-black/80"
            >
              <X className="size-4" aria-hidden />
            </button>
          </div>
        ))}
        {photos.length < limit && (
          <label className="grid aspect-square cursor-pointer place-items-center rounded-xl border-2 border-dashed border-violet-300 bg-card text-primary transition-colors hover:bg-violet-50 has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-violet-200">
            <span className="flex flex-col items-center gap-1 text-center text-xs font-medium">
              <Camera className="size-6" aria-hidden /> {t("ถ่ายรูป / เลือกรูป")}
            </span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              capture="environment"
              multiple
              className="sr-only"
              onChange={(e) => {
                add(e.target.files);
                e.target.value = "";
              }}
            />
          </label>
        )}
      </div>
      <p className="text-xs text-muted-foreground">{t("ส่งรูปได้อีก {n} รูปสำหรับงานนี้", { n: remaining })}</p>
      <label htmlFor="handover-note" className="block text-sm font-medium text-foreground">
        {t("หมายเหตุสภาพของ")} <span className="font-normal text-muted-foreground">({t("ไม่บังคับ")})</span>
      </label>
      <input
        id="handover-note"
        value={note}
        maxLength={300}
        onChange={(e) => setNote(e.target.value)}
        placeholder={t("เช่น มีรอยขีดข่วนที่ฝาข้าง ชาร์จไม่เข้า")}
        className="h-11 w-full rounded-xl border border-border bg-card px-3 text-base text-foreground placeholder:text-slate-400 focus:border-primary focus:outline-none focus:ring-4 focus:ring-violet-100"
      />
      {err && (
        <p role="alert" className="text-sm text-destructive">
          {tm(err)}
        </p>
      )}
      <button
        type="button"
        onClick={send}
        disabled={busy || !photos.length}
        className="btn-brand inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl px-5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Send className="size-4" aria-hidden />} {t("ส่งรูป")}
      </button>
    </div>
  );
}
