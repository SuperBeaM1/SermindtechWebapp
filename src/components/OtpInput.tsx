"use client";

import { useRef } from "react";
import { useT } from "@/i18n/client";

const LEN = 6;

export function OtpInput({
  value,
  onChange,
  disabled,
  invalid,
}: {
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
  invalid?: boolean;
}) {
  const { t } = useT();
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const digits = Array.from({ length: LEN }, (_, i) => value[i] ?? "");

  const setAt = (i: number, d: string) => {
    const next = digits.slice();
    next[i] = d;
    onChange(next.join("").slice(0, LEN));
  };

  const fill = (raw: string, from: number) => {
    const clean = raw.replace(/\D/g, "");
    if (!clean) return;
    const next = digits.slice();
    for (let k = 0; k < clean.length && from + k < LEN; k++) next[from + k] = clean[k];
    onChange(next.join(""));
    refs.current[Math.min(from + clean.length, LEN - 1)]?.focus();
  };

  return (
    <div className="flex justify-between gap-2" role="group" aria-label={t("รหัส OTP 6 หลัก")}>
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          value={d}
          disabled={disabled}
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          autoFocus={i === 0}
          aria-label={t("หลักที่ {n}", { n: i + 1 })}
          aria-invalid={invalid || undefined}
          maxLength={LEN}
          onChange={(e) => {
            const v = e.target.value.replace(/\D/g, "");
            if (v.length > 1) return fill(v, i);
            setAt(i, v);
            if (v && i < LEN - 1) refs.current[i + 1]?.focus();
          }}
          onKeyDown={(e) => {
            if (e.key === "Backspace" && !d && i > 0) {
              setAt(i - 1, "");
              refs.current[i - 1]?.focus();
              e.preventDefault();
            } else if (e.key === "ArrowLeft" && i > 0) refs.current[i - 1]?.focus();
            else if (e.key === "ArrowRight" && i < LEN - 1) refs.current[i + 1]?.focus();
          }}
          onPaste={(e) => {
            e.preventDefault();
            fill(e.clipboardData.getData("text"), i);
          }}
          onFocus={(e) => e.target.select()}
          className={`h-14 w-full min-w-0 rounded-xl border bg-card text-center text-2xl font-semibold tabular-nums text-foreground transition-colors duration-150 focus:outline-none focus:ring-4 disabled:opacity-60 ${
            invalid
              ? "border-destructive focus:ring-red-200"
              : "border-border focus:border-primary focus:ring-violet-200"
          }`}
        />
      ))}
    </div>
  );
}
