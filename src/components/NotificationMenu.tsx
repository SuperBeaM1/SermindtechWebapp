"use client";

import Link from "next/link";
import { Bell } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useT } from "@/i18n/client";
import { timeAgo } from "@/lib/jobs";

type Item = { id: string; title: string; body: string; href: string; readAt: string | null; createdAt: string };

const FRESH_MS = 20_000; // reopen within this time reuses the list instead of asking again
const CLOSE_DELAY_MS = 150; // lets the pointer cross the gap between the bell and the panel

/**
 * The bell in the header. It still links to /notifications (that is all a touch screen does).
 * With a mouse, or when the bell gets keyboard focus, a panel with the latest notifications opens
 * below it. The list is fetched on first open, so no page load pays for it.
 */
export function NotificationMenu({ count, label }: { count: number; label: string }) {
  const { t, tm } = useT();
  const router = useRouter();
  const root = useRef<HTMLDivElement>(null);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const loadedAt = useRef(0);
  const panelId = useId();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Item[] | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    if (Date.now() - loadedAt.current < FRESH_MS) return;
    loadedAt.current = Date.now();
    try {
      const res = await fetch("/api/notifications?limit=5", { cache: "no-store" });
      if (!res.ok) throw new Error(String(res.status));
      setItems((await res.json()).items as Item[]);
      setFailed(false);
    } catch {
      loadedAt.current = 0;
      setFailed(true);
    }
  }, []);

  const show = useCallback(() => {
    clearTimeout(hideTimer.current);
    setOpen(true);
    void load();
  }, [load]);
  const hideSoon = useCallback(() => {
    clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => setOpen(false), CLOSE_DELAY_MS);
  }, []);
  useEffect(() => () => clearTimeout(hideTimer.current), []);
  // Escape closes the panel even when it was opened by the mouse (focus is not inside it then).
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  function readOne(n: Item) {
    setOpen(false);
    if (n.readAt) return;
    setItems((cur) => cur?.map((i) => (i.id === n.id ? { ...i, readAt: new Date().toISOString() } : i)) ?? cur);
    fetch("/api/notifications", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id: n.id }),
      keepalive: true,
    })
      .then(() => router.refresh())
      .catch(() => {});
  }

  return (
    <div
      ref={root}
      className="relative"
      onPointerEnter={(e) => e.pointerType === "mouse" && show()}
      onPointerLeave={(e) => e.pointerType === "mouse" && hideSoon()}
      onFocus={(e) => e.target.matches(":focus-visible") && show()}
      onBlur={(e) => {
        if (!root.current?.contains(e.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      <Link
        href="/notifications"
        aria-label={label}
        aria-describedby={open ? panelId : undefined}
        className="relative grid size-11 place-items-center rounded-xl text-muted-foreground transition-colors hover:bg-violet-50 hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
      >
        <Bell className="size-5" aria-hidden />
        {count > 0 && (
          <span className="absolute right-1.5 top-1.5 grid min-w-5 place-items-center rounded-full bg-orange-700 px-1 text-[11px] font-bold leading-5 text-white tabular-nums">
            {count > 99 ? "99+" : count}
          </span>
        )}
      </Link>

      {open && (
        <div id={panelId} className="absolute right-0 top-full z-50 w-[22rem] max-w-[calc(100vw-1.5rem)] pt-2">
          <div className="overflow-hidden rounded-2xl border border-border bg-card text-left text-foreground shadow-xl">
            <p className="border-b border-border px-4 py-3 text-sm font-semibold">{t("การแจ้งเตือนล่าสุด")}</p>
            {failed ? (
              <p className="px-4 py-6 text-center text-sm text-muted-foreground">{t("โหลดการแจ้งเตือนไม่สำเร็จ")}</p>
            ) : items === null ? (
              <p className="px-4 py-6 text-center text-sm text-muted-foreground">{t("กำลังโหลด...")}</p>
            ) : items.length === 0 ? (
              <p className="px-4 py-6 text-center text-sm text-muted-foreground">{t("ยังไม่มีการแจ้งเตือน")}</p>
            ) : (
              <ul className="max-h-80 divide-y divide-border overflow-y-auto">
                {items.map((n) => {
                  const row = (
                    <div className="flex gap-3 px-4 py-3">
                      <span
                        className={`mt-0.5 grid size-7 shrink-0 place-items-center rounded-full ${n.readAt ? "bg-muted text-muted-foreground" : "bg-violet-100 text-primary"}`}
                      >
                        <Bell className="size-3.5" aria-hidden />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className={`text-sm text-foreground ${n.readAt ? "" : "font-semibold"}`}>
                          {tm(n.title)}
                          {!n.readAt && <span className="sr-only">{t("(ยังไม่อ่าน)")}</span>}
                        </p>
                        {n.body && <p className="mt-0.5 truncate text-xs text-muted-foreground">{tm(n.body)}</p>}
                        <p className="mt-0.5 text-xs text-muted-foreground">{timeAgo(n.createdAt, t)}</p>
                      </div>
                      {!n.readAt && <span className="mt-2 size-2 shrink-0 rounded-full bg-orange-500" aria-hidden />}
                    </div>
                  );
                  return (
                    <li key={n.id}>
                      {n.href ? (
                        <Link
                          href={n.href}
                          onClick={() => readOne(n)}
                          className="block transition-colors hover:bg-muted/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
                        >
                          {row}
                        </Link>
                      ) : (
                        row
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
            <Link
              href="/notifications"
              onClick={() => setOpen(false)}
              className="block border-t border-border px-4 py-3 text-center text-sm font-semibold text-primary transition-colors hover:bg-muted/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
            >
              {t("ดูการแจ้งเตือนทั้งหมด")}
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
