"use client";

import { useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { useT } from "@/i18n/client";
import { NOTIFY_KINDS, NOTIFY_KIND_LABELS, type NotifyKind } from "@/lib/notify-kinds";

/** Ticked = also sent to LINE. Every notification is still saved on the web. Saves on each change. */
export function NotificationPrefs({ mute: initial, admin, linked }: { mute: string[]; admin: boolean; linked: boolean }) {
  const { t, tm } = useT();
  const [mute, setMute] = useState<string[]>(initial);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const kinds = NOTIFY_KINDS.filter((k) => k !== "admin" || admin);

  async function toggle(kind: NotifyKind, on: boolean) {
    const next = on ? mute.filter((k) => k !== kind) : [...mute, kind];
    const prev = mute;
    setMute(next);
    setSaving(true);
    setSaved(false);
    setError("");
    const res = await fetch("/api/account/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mute: next }),
    }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    setSaving(false);
    if (!res?.ok) {
      setMute(prev);
      return setError(data?.error ?? "บันทึกไม่สำเร็จ ลองอีกครั้ง");
    }
    setSaved(true);
  }

  return (
    <fieldset className="space-y-3" disabled={saving}>
      <legend className="sr-only">{t("ส่งเข้า LINE")}</legend>
      {!linked && <p className="text-sm text-muted-foreground">{t("ยังไม่ได้เชื่อม LINE ตั้งค่าไว้ก่อนได้ จะมีผลเมื่อเชื่อม LINE แล้ว")}</p>}
      {kinds.map((k) => (
        <label key={k} htmlFor={`notify-${k}`} className="flex cursor-pointer items-start gap-3 rounded-xl border border-border p-3 hover:bg-muted">
          <input
            id={`notify-${k}`}
            type="checkbox"
            checked={!mute.includes(k)}
            onChange={(e) => toggle(k, e.target.checked)}
            className="mt-0.5 size-5 shrink-0 cursor-pointer accent-[var(--color-primary)]"
          />
          <span>
            <span className="block text-sm font-medium text-foreground">{t(NOTIFY_KIND_LABELS[k].label)}</span>
            <span className="block text-sm text-muted-foreground">{t(NOTIFY_KIND_LABELS[k].hint)}</span>
          </span>
        </label>
      ))}
      <p className="min-h-5 text-sm" aria-live="polite">
        {saving ? (
          <span className="inline-flex items-center gap-1.5 text-muted-foreground">
            <Loader2 className="size-4 animate-spin" aria-hidden /> {t("กำลังบันทึก")}
          </span>
        ) : error ? (
          <span role="alert" className="text-destructive">{tm(error)}</span>
        ) : saved ? (
          <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
            <CheckCircle2 className="size-4" aria-hidden /> {t("บันทึกแล้ว")}
          </span>
        ) : null}
      </p>
    </fieldset>
  );
}
