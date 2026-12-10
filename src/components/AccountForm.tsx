"use client";

import { useRefresh } from "@/lib/use-refresh";
import { useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { Field, badCls, inputCls, okCls } from "./TechnicianFields";
import { NAME_MAX, validateName } from "@/lib/platform-shared";
import { useT } from "@/i18n/client";

export function AccountForm({ firstName, lastName }: { firstName: string; lastName: string }) {
  const { t, tm } = useT();
  const [refreshing, refresh] = useRefresh();
  const [v, setV] = useState({ firstName, lastName });
  const [errors, setErrors] = useState<{ firstName?: string; lastName?: string }>({});
  const [sending, setBusy] = useState(false);
  const busy = sending || refreshing;
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={async (e) => {
        e.preventDefault();
        const errs = validateName(v.firstName, v.lastName);
        setErrors(errs);
        if (Object.keys(errs).length) return;
        setBusy(true);
        const res = await fetch("/api/account", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(v),
        }).catch(() => null);
        const data = await res?.json().catch(() => ({}));
        setBusy(false);
        if (!res?.ok) {
          if (data?.errors) setErrors(data.errors);
          return setMsg({ ok: false, text: data?.error ?? "บันทึกไม่สำเร็จ" });
        }
        setMsg({ ok: true, text: "บันทึกแล้ว" });
        refresh();
      }}
    >
      <div className="grid gap-5 sm:grid-cols-2">
        {(["firstName", "lastName"] as const).map((k) => (
          <Field key={k} id={k} label={k === "firstName" ? t("ชื่อ") : t("นามสกุล")} error={errors[k]}>
            <input
              id={k}
              autoComplete={k === "firstName" ? "given-name" : "family-name"}
              maxLength={NAME_MAX}
              value={v[k]}
              onChange={(e) => {
                setV({ ...v, [k]: e.target.value });
                setMsg(null);
                if (errors[k]) setErrors({ ...errors, [k]: undefined });
              }}
              aria-invalid={!!errors[k]}
              className={`${inputCls} ${errors[k] ? badCls : okCls}`}
            />
          </Field>
        ))}
      </div>
      {msg && (
        <p role={msg.ok ? "status" : "alert"} className={`flex items-center gap-2 text-sm ${msg.ok ? "text-emerald-700" : "text-destructive"}`}>
          {msg.ok && <CheckCircle2 className="size-4" aria-hidden />}
          {tm(msg.text)}
        </p>
      )}
      <button
        type="submit"
        disabled={busy}
        className="inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary px-6 font-semibold text-on-primary transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60"
      >
        {busy && <Loader2 className="size-5 animate-spin" aria-hidden />}
        {t("บันทึก")}
      </button>
    </form>
  );
}
