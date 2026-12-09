"use client";

import { useState } from "react";
import { CheckCircle2, ExternalLink, Loader2 } from "lucide-react";
import { useRefresh } from "@/lib/use-refresh";

const OA_ID = "@464ynekq";
const btn =
  "inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60";
const lineBtn = `${btn} bg-[#06C755] text-white hover:bg-[#05b04b] focus-visible:outline-[#06C755]`;
const ghostBtn = `${btn} border border-border bg-card text-foreground hover:bg-muted focus-visible:outline-primary`;

/** Link LINE: get a one-time code, send it to the OA, then refresh to see the linked state. */
export function LineSettings({ linkedAt, enabled }: { linkedAt: string | null; enabled: boolean }) {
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
          เชื่อมแล้วเมื่อ {new Date(linkedAt).toLocaleDateString("th-TH", { dateStyle: "medium" })}
        </span>
        <button
          type="button"
          disabled={working}
          className={ghostBtn}
          onClick={async () => (await call("DELETE")) && refresh()}
        >
          {working && <Loader2 className="size-4 animate-spin" aria-hidden />}
          ยกเลิกการเชื่อม
        </button>
        {error && <p role="alert" className="w-full text-sm text-destructive">{error}</p>}
      </div>
    );

  if (!enabled) return <p className="text-sm text-muted-foreground">ระบบแจ้งเตือนทาง LINE จะเปิดให้ใช้เร็วๆ นี้</p>;

  return (
    <div className="space-y-4">
      {!link ? (
        <button type="button" disabled={working} className={lineBtn} onClick={async () => setLink(await call("POST"))}>
          {working && <Loader2 className="size-4 animate-spin" aria-hidden />}
          เชื่อม LINE
        </button>
      ) : (
        <div className="space-y-3 rounded-xl bg-muted p-4">
          <p className="text-sm text-foreground">
            กดปุ่มด้านล่างเพื่อเปิดแชท <b>{OA_ID}</b> แล้วกดส่งข้อความที่พิมพ์ไว้ให้
            <br />
            หรือเพิ่มเพื่อน {OA_ID} แล้วพิมพ์ <b className="font-mono tracking-wider">LINK {link.code}</b> (รหัสใช้ได้ 10 นาที)
          </p>
          <div className="flex flex-wrap gap-3">
            <a href={link.url} target="_blank" rel="noopener noreferrer" className={lineBtn}>
              เปิด LINE เพื่อส่งรหัส <ExternalLink className="size-4" aria-hidden />
            </a>
            <button type="button" disabled={working} className={ghostBtn} onClick={refresh}>
              {working && <Loader2 className="size-4 animate-spin" aria-hidden />}
              ส่งแล้ว ตรวจสถานะ
            </button>
          </div>
        </div>
      )}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
