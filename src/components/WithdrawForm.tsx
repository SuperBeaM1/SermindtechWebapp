"use client";

import { useRefresh } from "@/lib/use-refresh";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Field, badCls, inputCls, okCls } from "./TechnicianFields";
import { useT } from "@/i18n/client";

export function WithdrawForm({ available }: { available: number }) {
  const { t } = useT();
  const [refreshing, refresh] = useRefresh();
  const [amount, setAmount] = useState("");
  const [err, setErr] = useState("");
  const [sending, setBusy] = useState(false);
  const busy = sending || refreshing;
  const disabled = available < 100;

  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const n = Number(amount);
        if (!Number.isInteger(n) || n < 100) return setErr("ถอนขั้นต่ำ 100 บาท (จำนวนเต็ม)");
        if (n > available) return setErr("ยอดที่ถอนได้ไม่พอ");
        setBusy(true);
        const res = await fetch("/api/wallet/withdraw", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ amount: n }),
        }).catch(() => null);
        const data = await res?.json().catch(() => ({}));
        setBusy(false);
        if (!res?.ok) return setErr(data?.error ?? "ถอนไม่สำเร็จ");
        setAmount("");
        refresh();
      }}
    >
      <Field id="amount" label={t("จำนวนเงินที่ถอน (บาท)")} error={err || undefined} hint={t("ขั้นต่ำ 100 บาท")}>
        <div className="flex gap-2">
          <input
            id="amount"
            type="number"
            inputMode="numeric"
            min={100}
            max={available}
            disabled={disabled}
            value={amount}
            onChange={(e) => {
              setAmount(e.target.value);
              setErr("");
            }}
            aria-invalid={!!err}
            className={`${inputCls} ${err ? badCls : okCls}`}
          />
          <button
            type="button"
            disabled={disabled}
            onClick={() => setAmount(String(available))}
            className="h-12 shrink-0 cursor-pointer rounded-xl border border-border bg-card px-4 text-sm font-semibold text-foreground hover:bg-muted disabled:opacity-50"
          >
            {t("ถอนทั้งหมด")}
          </button>
        </div>
      </Field>
      <button
        type="submit"
        disabled={busy || disabled}
        className="inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary px-6 font-semibold text-on-primary transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60"
      >
        {busy && <Loader2 className="size-5 animate-spin" aria-hidden />}
        {t("ขอถอนเงิน")}
      </button>
    </form>
  );
}
