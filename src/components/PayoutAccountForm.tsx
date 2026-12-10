"use client";

import { useRefresh } from "@/lib/use-refresh";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Field, badCls, inputCls, okCls } from "./TechnicianFields";
import { BANKS, validatePayout, type PayoutInput } from "@/lib/platform-shared";
import { useT } from "@/i18n/client";

/** accountMasked: only the last digits ever reach the browser. */
type Saved = { bankCode: string; accountMasked: string; accountName: string } | null;

export function PayoutAccountForm({ saved }: { saved: Saved }) {
  const { t, tm } = useT();
  const [refreshing, refresh] = useRefresh();
  const [editing, setEditing] = useState(!saved);
  const [v, setV] = useState<PayoutInput>({
    bankCode: saved?.bankCode ?? "",
    accountNumber: "",
    accountName: saved?.accountName ?? "",
  });
  const [errors, setErrors] = useState<Partial<Record<keyof PayoutInput | "form", string>>>({});
  const [sending, setBusy] = useState(false);
  const busy = sending || refreshing;

  if (saved && !editing)
    return (
      <div>
        <p className="font-semibold text-foreground">{t(BANKS[saved.bankCode as keyof typeof BANKS] ?? saved.bankCode)}</p>
        <p className="mt-0.5 tabular-nums text-foreground">{saved.accountMasked}</p>
        <p className="text-sm text-muted-foreground">{saved.accountName}</p>
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="mt-3 cursor-pointer text-sm font-semibold text-primary hover:underline"
        >
          {t("เปลี่ยนบัญชีรับเงิน")}
        </button>
      </div>
    );

  const set = (k: keyof PayoutInput) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setV((x) => ({ ...x, [k]: e.target.value }));
    setErrors((x) => ({ ...x, [k]: undefined, form: undefined }));
  };

  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const errs = validatePayout(v);
        setErrors(errs);
        if (Object.keys(errs).length) return;
        setBusy(true);
        const res = await fetch("/api/wallet/payout-account", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(v),
        }).catch(() => null);
        const data = await res?.json().catch(() => ({}));
        setBusy(false);
        if (!res?.ok) return setErrors({ ...(data?.errors ?? {}), form: data?.error ?? "บันทึกไม่สำเร็จ" });
        setEditing(false);
        setV((x) => ({ ...x, accountNumber: "" }));
        refresh();
      }}
    >
      <Field id="bankCode" label={t("ธนาคาร")} error={errors.bankCode}>
        <select
          id="bankCode"
          value={v.bankCode}
          onChange={set("bankCode")}
          aria-invalid={!!errors.bankCode}
          className={`${inputCls} ${errors.bankCode ? badCls : okCls}`}
        >
          <option value="">{t("เลือกธนาคาร")}</option>
          {Object.entries(BANKS).map(([code, name]) => (
            <option key={code} value={code}>
              {t(name)}
            </option>
          ))}
        </select>
      </Field>
      <Field id="accountNumber" label={t("เลขบัญชี")} error={errors.accountNumber} hint={t("ตัวเลข 10–15 หลัก ไม่ต้องใส่ขีด")}>
        <input
          id="accountNumber"
          inputMode="numeric"
          autoComplete="off"
          value={v.accountNumber}
          onChange={set("accountNumber")}
          aria-invalid={!!errors.accountNumber}
          className={`${inputCls} tabular-nums ${errors.accountNumber ? badCls : okCls}`}
        />
      </Field>
      <Field id="accountName" label={t("ชื่อบัญชี")} error={errors.accountName} hint={t("ตรงกับหน้าสมุดบัญชี ต้องเป็นชื่อของคุณ")}>
        <input
          id="accountName"
          maxLength={100}
          value={v.accountName}
          onChange={set("accountName")}
          aria-invalid={!!errors.accountName}
          className={`${inputCls} ${errors.accountName ? badCls : okCls}`}
        />
      </Field>
      {errors.form && (
        <p role="alert" className="text-sm text-destructive">
          {tm(errors.form)}
        </p>
      )}
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={busy}
          className="inline-flex h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary px-5 font-semibold text-on-primary hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60"
        >
          {busy && <Loader2 className="size-4 animate-spin" aria-hidden />}
          {t("บันทึกบัญชีรับเงิน")}
        </button>
        {saved && (
          <button
            type="button"
            onClick={() => setEditing(false)}
            className="h-11 cursor-pointer rounded-xl px-4 text-sm font-semibold text-muted-foreground hover:bg-muted"
          >
            {t("ยกเลิก")}
          </button>
        )}
      </div>
    </form>
  );
}
