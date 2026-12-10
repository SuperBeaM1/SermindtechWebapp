"use client";

import { useState } from "react";
import { CheckCircle2, ExternalLink, Loader2 } from "lucide-react";
import { useRefresh } from "@/lib/use-refresh";
import { useT } from "@/i18n/client";
import { formatDate } from "@/i18n/core";

const OA_ID = "@464ynekq";
const btn =
  "inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60";
const lineBtn = `${btn} bg-[#06C755] text-white hover:bg-[#05b04b] focus-visible:outline-[#06C755]`;
const ghostBtn = `${btn} border border-border bg-card text-foreground hover:bg-muted focus-visible:outline-primary`;

/** Link LINE: get a one-time code, send it to the OA, then refresh to see the linked state. */
export function LineSettings({ linkedAt, enabled }: { linkedAt: string | null; enabled: boolean }) {
  const { t, tm, locale } = useT();
  const [refreshing, refresh] = useRefresh();
  const [link, setLink] = useState<{ code: string; url: string } | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const working = busy || refreshing;

  async function call(method: "POST" | "DELETE") {
    setBusy(true);
    setError("");
    const res = await fetch("/api/account/line", { method }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    setBusy(false);
    if (!res?.ok) return setError(data?.error ?? "ทำรายการไม่สำเร็จ ลองอีกครั้ง"), null;
    return data;
  }

  if (linkedAt)
    return (
      <div className="flex flex-wrap items-center gap-3">
        <span className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700">
          <CheckCircle2 className="size-4" aria-hidden />
          {t("เชื่อมแล้วเมื่อ")}{" "}{formatDate(linkedAt, locale)}
        </span>
        <button
          type="button"
          disabled={working}
          className={ghostBtn}
          onClick={async () => (await call("DELETE")) && refresh()}
        >
          {working && <Loader2 className="size-4 animate-spin" aria-hidden />}
          {t("ยกเลิกการเชื่อม")}
        </button>
        {error && <p role="alert" className="w-full text-sm text-destructive">{tm(error)}</p>}
      </div>
    );

  if (!enabled) return <p className="text-sm text-muted-foreground">{t("ระบบแจ้งเตือนทาง LINE จะเปิดให้ใช้เร็วๆ นี้")}</p>;

  return (
    <div className="space-y-4">
      {!link ? (
        <button type="button" disabled={working} className={lineBtn} onClick={async () => setLink(await call("POST"))}>
          {working && <Loader2 className="size-4 animate-spin" aria-hidden />}
          {t("เชื่อม LINE")}
        </button>
      ) : (
        <div className="space-y-3 rounded-xl bg-muted p-4">
          <p className="text-sm text-foreground">
            {t("กดปุ่มด้านล่างเพื่อเปิดแชท {oa} แล้วกดส่งข้อความที่พิมพ์ไว้ให้", { oa: OA_ID })}
            <br />
            {t("หรือเพิ่มเพื่อน {oa} แล้วพิมพ์ LINK {code} (รหัสใช้ได้ 10 นาที)", { oa: OA_ID, code: link.code })}
          </p>
          <div className="flex flex-wrap gap-3">
            <a href={link.url} target="_blank" rel="noopener noreferrer" className={lineBtn}>
              {t("เปิด LINE เพื่อส่งรหัส")}{" "}<ExternalLink className="size-4" aria-hidden />
            </a>
            <button type="button" disabled={working} className={ghostBtn} onClick={refresh}>
              {working && <Loader2 className="size-4 animate-spin" aria-hidden />}
              {t("ส่งแล้ว ตรวจสถานะ")}
            </button>
          </div>
        </div>
      )}
      {error && <p role="alert" className="text-sm text-destructive">{tm(error)}</p>}
    </div>
  );
}
