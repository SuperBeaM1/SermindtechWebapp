"use client";

import { useState } from "react";
import { Eye, EyeOff, Lock } from "lucide-react";
import { useT } from "@/i18n/client";
import { badCls, inputCls, okCls } from "./TechnicianFields";

export function PasswordInput({
  id,
  value,
  onChange,
  invalid,
  autoComplete,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  invalid: boolean;
  autoComplete: "current-password" | "new-password";
}) {
  const { t } = useT();
  const [shown, setShown] = useState(false);
  return (
    <div className="relative">
      <Lock className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-slate-400" aria-hidden />
      <input
        id={id}
        type={shown ? "text" : "password"}
        autoComplete={autoComplete}
        maxLength={128}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={invalid}
        aria-describedby={invalid ? `${id}-err` : undefined}
        className={`${inputCls} pl-12 pr-12 ${invalid ? badCls : okCls}`}
      />
      <button
        type="button"
        onClick={() => setShown((s) => !s)}
        aria-label={shown ? t("ซ่อนรหัสผ่าน") : t("แสดงรหัสผ่าน")}
        aria-pressed={shown}
        className="absolute right-1.5 top-1/2 grid size-10 -translate-y-1/2 cursor-pointer place-items-center rounded-lg text-slate-500 hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary"
      >
        {shown ? <EyeOff className="size-5" aria-hidden /> : <Eye className="size-5" aria-hidden />}
      </button>
    </div>
  );
}
