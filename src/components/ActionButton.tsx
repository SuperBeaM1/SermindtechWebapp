"use client";

import { useRefresh } from "@/lib/use-refresh";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { useT } from "@/i18n/client";

const VARIANTS = {
  primary:
    "brand-gradient text-white focus-visible:outline-primary",
  outline:
    "border border-border bg-card text-foreground hover:bg-muted focus-visible:outline-primary",
  danger:
    "border border-border bg-card text-destructive hover:bg-red-50 focus-visible:outline-destructive",
  success:
    "bg-emerald-600 text-white hover:bg-emerald-700 focus-visible:outline-emerald-600",
} as const;

/** Small client button that calls an API route, then refreshes the server page. */
export function ActionButton({
  url,
  method = "POST",
  body,
  label,
  confirmText,
  variant = "primary",
  size = "md",
  icon,
  disabled = false,
}: {
  url: string;
  method?: "POST" | "PATCH" | "DELETE" | "PUT";
  body?: unknown;
  label: string;
  confirmText?: string;
  variant?: keyof typeof VARIANTS;
  size?: "sm" | "md";
  icon?: React.ReactNode;
  disabled?: boolean;
}) {
  const { tm } = useT();
  const [refreshing, refresh] = useRefresh();
  const [sending, setBusy] = useState(false);
  const busy = sending || refreshing;
  const [err, setErr] = useState("");
  return (
    <span className="inline-flex flex-col">
      <button
        type="button"
        disabled={busy || disabled}
        onClick={async () => {
          if (confirmText && !confirm(confirmText)) return;
          setBusy(true);
          setErr("");
          const res = await fetch(url, {
            method,
            headers: body === undefined ? undefined : { "Content-Type": "application/json" },
            body: body === undefined ? undefined : JSON.stringify(body),
          }).catch(() => null);
          const data = await res?.json().catch(() => ({}));
          setBusy(false);
          if (!res?.ok) return setErr(data?.error ?? "ไม่สำเร็จ ลองอีกครั้ง");
          refresh();
        }}
        className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60 ${
          size === "sm" ? "h-9 px-3 text-sm" : "h-11 px-5 text-sm"
        } ${VARIANTS[variant]}`}
      >
        {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : icon}
        {label}
      </button>
      {err && (
        <span role="alert" className="mt-1 text-sm text-destructive">
          {tm(err)}
        </span>
      )}
    </span>
  );
}
