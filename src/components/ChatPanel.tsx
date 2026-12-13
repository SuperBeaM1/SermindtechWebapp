"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, MessageCircle, Send } from "lucide-react";
import type { Message, Thread } from "@/lib/jobs-db";
import { formatDateTime } from "@/i18n/core";
import { useT } from "@/i18n/client";

const POLL_MS = 4000;

export function ChatPanel({
  jobId,
  meId,
  otherName,
  initial,
  canSend,
  closedText,
  thread = "tech",
  customerId,
  viewerIsAdmin = false,
  allowNote = false,
}: {
  jobId: string;
  meId: string;
  otherName: string;
  initial: Message[];
  canSend: boolean;
  /** Shown instead of the input when sending is closed. */
  closedText?: string;
  thread?: Thread;
  /** Admin thread: every sender who is not the customer is shown as the SermindTech admin. */
  customerId?: string;
  viewerIsAdmin?: boolean;
  /** Admins on call-back requests can save a call summary as a note. */
  allowNote?: boolean;
}) {
  const { t, tm, locale } = useT();
  const [messages, setMessages] = useState<Message[]>(initial);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [note, setNote] = useState(false);
  const qs = thread === "admin" ? "thread=admin" : "";
  const fromAdmin = (m: Message) => thread === "admin" && m.senderId !== customerId;
  const listRef = useRef<HTMLOListElement>(null);
  const lastRef = useRef(initial.at(-1)?.createdAt);

  const merge = (incoming: Message[]) => {
    if (!incoming.length) return;
    setMessages((cur) => {
      const seen = new Set(cur.map((m) => m.id));
      const next = [...cur, ...incoming.filter((m) => !seen.has(m.id))];
      lastRef.current = next.at(-1)?.createdAt;
      return next;
    });
  };

  // Poll for new messages while the tab is visible and the job is still active.
  useEffect(() => {
    if (!canSend) return;
    const tick = async () => {
      if (document.hidden) return;
      const params = [qs, lastRef.current ? `after=${encodeURIComponent(lastRef.current)}` : ""].filter(Boolean).join("&");
      const res = await fetch(`/api/jobs/${jobId}/messages${params ? `?${params}` : ""}`).catch(() => null);
      if (res?.ok) merge((await res.json()).messages ?? []);
    };
    const t = setInterval(tick, POLL_MS);
    return () => clearInterval(t);
  }, [jobId, canSend, qs]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [messages.length]);

  const send = async () => {
    const body = text.trim();
    if (!body || busy) return;
    setBusy(true);
    setErr("");
    const res = await fetch(`/api/jobs/${jobId}/messages${qs ? `?${qs}` : ""}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body, note: allowNote && note }),
    }).catch(() => null);
    setBusy(false);
    const data = await res?.json().catch(() => ({}));
    if (!res?.ok) return setErr(data?.error ?? "ส่งไม่สำเร็จ ลองอีกครั้ง");
    setText("");
    setNote(false);
    merge([data.message]);
  };

  return (
    <section className="rounded-2xl border border-border bg-card shadow-sm" aria-labelledby={`chat-title-${thread}`}>
      <div className="flex items-center gap-2 border-b border-border px-5 py-4">
        <MessageCircle className="size-5 text-primary" aria-hidden />
        <h2 id={`chat-title-${thread}`} className="font-semibold text-foreground">
          {t("แชทกับ")}{" "}{otherName}
        </h2>
      </div>

      <ol ref={listRef} className="h-80 space-y-3 overflow-y-auto px-5 py-4" aria-live="polite">
        {messages.length === 0 && (
          <li className="py-10 text-center text-sm text-muted-foreground">
            {t("ยังไม่มีข้อความ เริ่มคุยเรื่องเวลานัดหรือรายละเอียดงานได้เลย")}
          </li>
        )}
        {messages.map((m) => {
          const mine = m.senderId === meId || (viewerIsAdmin && fromAdmin(m));
          return (
            <li key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
              <div className="max-w-[80%]">
                {(fromAdmin(m) || m.isNote) && (
                  <p className={`mb-1 text-xs font-semibold text-primary ${mine ? "text-right" : ""}`}>
                    {fromAdmin(m) && t("แอดมิน SermindTech")}
                    {m.isNote && <span className="ml-1.5 rounded-full bg-amber-100 px-2 py-0.5 text-amber-900">{t("สรุปการคุยทางโทรศัพท์")}</span>}
                  </p>
                )}
                <p
                  className={`whitespace-pre-wrap break-words rounded-2xl px-4 py-2 text-sm ${
                    mine ? "rounded-br-sm brand-gradient text-white" : "rounded-bl-sm bg-muted text-foreground"
                  }`}
                >
                  {tm(m.body)}
                </p>
                <p className={`mt-1 text-xs text-muted-foreground ${mine ? "text-right" : ""}`}>
                  <time dateTime={m.createdAt} suppressHydrationWarning>
                    {formatDateTime(m.createdAt, locale)}
                  </time>
                </p>
              </div>
            </li>
          );
        })}
      </ol>

      {canSend ? (
        <form
          className="border-t border-border p-3"
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
        >
          <div className="flex items-end gap-2">
            <label htmlFor={`chat-input-${thread}`} className="sr-only">
              {t("ข้อความ")}
            </label>
            <textarea
              id={`chat-input-${thread}`}
              rows={1}
              maxLength={1000}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  send();
                }
              }}
              placeholder={t("พิมพ์ข้อความ… (Enter เพื่อส่ง)")}
              className="max-h-32 min-h-11 flex-1 resize-y rounded-xl border border-border bg-card px-4 py-2.5 text-base text-foreground placeholder:text-slate-400 focus:border-primary focus:outline-none focus:ring-4 focus:ring-violet-100"
            />
            <button
              type="submit"
              disabled={busy || !text.trim()}
              aria-label={t("ส่งข้อความ")}
              className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-xl brand-gradient text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50"
            >
              {busy ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <Send className="size-5" aria-hidden />}
            </button>
          </div>
          {allowNote && (
            <label className="mt-2 flex cursor-pointer items-center gap-2 text-sm text-muted-foreground">
              <input type="checkbox" checked={note} onChange={(e) => setNote(e.target.checked)} className="size-4 accent-violet-600" />
              {t("บันทึกเป็นสรุปการคุยทางโทรศัพท์ (ลูกค้าเห็นด้วย)")}
            </label>
          )}
          {err && (
            <p role="alert" className="mt-2 text-sm text-destructive">
              {tm(err)}
            </p>
          )}
        </form>
      ) : (
        <p className="border-t border-border px-5 py-3 text-sm text-muted-foreground">{closedText ?? t("งานนี้ปิดแล้ว ดูข้อความย้อนหลังได้อย่างเดียว")}</p>
      )}
    </section>
  );
}
