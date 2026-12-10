"use client";
import { useT } from "@/i18n/client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2 } from "lucide-react";

// The server checks this exact Thai word; the form asks the reader to type it in their own language.
const WORD = "ปิดบัญชี";

export function CloseAccountForm() {
  const { t, tm } = useT();
  const word = t(WORD);
  const router = useRouter();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  return (
    <form
      className="space-y-3"
      onSubmit={async (e) => {
        e.preventDefault();
        if (text.trim().toLowerCase() !== word.toLowerCase()) return setErr(t('พิมพ์คำว่า "{word}" เพื่อยืนยัน', { word }));
        setBusy(true);
        setErr("");
        const res = await fetch("/api/account/close", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ confirm: WORD }),
        }).catch(() => null);
        const data = await res?.json().catch(() => ({}));
        if (!res?.ok) {
          setBusy(false);
          return setErr(data?.error ?? "ปิดบัญชีไม่สำเร็จ");
        }
        router.replace("/");
        router.refresh();
      }}
    >
      <label htmlFor="close-confirm" className="block text-sm text-foreground">
        {t('พิมพ์คำว่า "{word}" เพื่อยืนยัน', { word })}
      </label>
      <input
        id="close-confirm"
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setErr("");
        }}
        aria-invalid={!!err}
        aria-describedby={err ? "close-err" : undefined}
        autoComplete="off"
        className="h-11 w-full rounded-xl border border-border bg-card px-3 text-base focus:border-destructive focus:outline-none focus:ring-4 focus:ring-red-100"
      />
      {err && (
        <p id="close-err" role="alert" className="text-sm text-destructive">
          {tm(err)}
        </p>
      )}
      <button
        type="submit"
        disabled={busy}
        className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl bg-destructive px-5 font-semibold text-white hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-destructive disabled:opacity-60"
      >
        {busy && <Loader2 className="size-4 animate-spin" aria-hidden />}
        {t("ปิดบัญชีถาวร")}
      </button>
    </form>
  );
}
