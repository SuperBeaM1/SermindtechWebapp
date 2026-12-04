"use client";

import { useState } from "react";
import { BadgeCheck, Loader2, Mail } from "lucide-react";
import { useRefresh } from "@/lib/use-refresh";
import { OtpInput } from "./OtpInput";
import { Field, badCls, inputCls, okCls } from "./TechnicianFields";

const btn =
  "inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60";

/** Add, verify, change or remove the account email. A new email only counts after its code is entered. */
export function EmailSettings({ email, verified }: { email: string | null; verified: boolean }) {
  const [refreshing, refresh] = useRefresh();
  const [value, setValue] = useState(verified ? "" : (email ?? ""));
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [devCode, setDevCode] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState("");
  const [editing, setEditing] = useState(!email);
  const busy = sending || refreshing;

  async function call(url: string, method: string, body?: unknown) {
    setSending(true);
    setErr("");
    const res = await fetch(url, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    setSending(false);
    if (!res?.ok) {
      setErr(data?.error ?? "ไม่สำเร็จ ลองอีกครั้ง");
      return null;
    }
    return data;
  }

  async function sendCode(target: string) {
    const data = await call("/api/account/email", "POST", { email: target });
    if (!data) return;
    setSentTo(data.email);
    setDevCode(data.devCode ?? null);
    setCode("");
  }

  async function confirm(v = code) {
    if (v.length !== 6 || busy) return;
    const data = await call("/api/account/email/verify", "POST", { code: v });
    if (!data) return setCode("");
    setSentTo(null);
    setEditing(false);
    setValue("");
    refresh();
  }

  if (sentTo)
    return (
      <div>
        <p className="text-sm text-muted-foreground">
          กรอกรหัส 6 หลักที่ส่งไปยัง <span className="break-all font-semibold text-foreground">{sentTo}</span>
        </p>
        {devCode && (
          <p className="mt-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-sm text-amber-900" role="status">
            <span className="font-semibold">โหมดทดสอบ:</span> ยังไม่ได้ส่งอีเมลจริง รหัสคือ{" "}
            <span className="font-mono font-bold tracking-widest">{devCode}</span>
          </p>
        )}
        <div className="mt-4">
          <OtpInput
            value={code}
            disabled={busy}
            invalid={!!err}
            onChange={(v) => {
              setCode(v);
              if (err) setErr("");
              if (/^\d{6}$/.test(v)) confirm(v);
            }}
          />
        </div>
        <p className="mt-2 min-h-5 text-sm text-destructive" role="alert">
          {err}
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          <button type="button" disabled={busy || code.length !== 6} onClick={() => confirm()} className={`${btn} bg-primary text-on-primary hover:bg-primary-hover`}>
            {busy && <Loader2 className="size-4 animate-spin" aria-hidden />} ยืนยันอีเมล
          </button>
          <button type="button" disabled={busy} onClick={() => setSentTo(null)} className={`${btn} border border-border bg-card text-foreground hover:bg-muted`}>
            ยกเลิก
          </button>
        </div>
      </div>
    );

  return (
    <div>
      {email && !editing && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <Mail className="size-5 text-muted-foreground" aria-hidden />
          <span className="break-all text-lg font-medium text-foreground">{email}</span>
          {verified ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-900">
              <BadgeCheck className="size-3.5" aria-hidden /> ยืนยันแล้ว
            </span>
          ) : (
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900">ยังไม่ยืนยัน</span>
          )}
        </div>
      )}
      {email && !editing && (
        <div className="mt-4 flex flex-wrap gap-2">
          {!verified && (
            <button type="button" disabled={busy} onClick={() => sendCode(email)} className={`${btn} bg-primary text-on-primary hover:bg-primary-hover`}>
              {busy && <Loader2 className="size-4 animate-spin" aria-hidden />} ส่งรหัสยืนยัน
            </button>
          )}
          <button type="button" disabled={busy} onClick={() => setEditing(true)} className={`${btn} border border-border bg-card text-foreground hover:bg-muted`}>
            เปลี่ยนอีเมล
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              if (await call("/api/account/email", "DELETE")) refresh();
            }}
            className={`${btn} border border-border bg-card text-destructive hover:bg-red-50`}
          >
            ลบอีเมล
          </button>
        </div>
      )}
      {(editing || !email) && (
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            sendCode(value);
          }}
        >
          <Field id="account-email" label={email ? "อีเมลใหม่" : "อีเมล"} error={err || undefined}>
            <input
              id="account-email"
              type="email"
              inputMode="email"
              autoComplete="email"
              maxLength={254}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="you@example.com"
              className={`${inputCls} ${err ? badCls : okCls}`}
            />
          </Field>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="submit" disabled={busy || !value.trim()} className={`${btn} bg-primary text-on-primary hover:bg-primary-hover`}>
              {busy && <Loader2 className="size-4 animate-spin" aria-hidden />} ส่งรหัสยืนยัน
            </button>
            {email && (
              <button type="button" onClick={() => setEditing(false)} className={`${btn} border border-border bg-card text-foreground hover:bg-muted`}>
                ยกเลิก
              </button>
            )}
          </div>
        </form>
      )}
      {err && !(editing || !email) && (
        <p className="mt-2 text-sm text-destructive" role="alert">
          {err}
        </p>
      )}
    </div>
  );
}
