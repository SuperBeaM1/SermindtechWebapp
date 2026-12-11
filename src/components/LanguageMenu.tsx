"use client";

import { Check, Globe } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { LANG_COOKIE, LOCALES, type Locale } from "@/i18n/core";

const NAMES: Record<Locale, string> = { th: "ไทย", en: "English", lo: "ລາວ", my: "မြန်မာ" };
const SHORT: Record<Locale, string> = { th: "TH", en: "EN", lo: "LO", my: "MY" };

function saveChoice(l: Locale) {
  document.cookie = `${LANG_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
}

/**
 * One small globe button for the header. It opens a short list of languages and remembers the
 * choice in a cookie. The label is bilingual on purpose: it must be readable in any language.
 */
export function LanguageMenu({ current, className = "" }: { current: Locale; className?: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  // <html lang> is static Thai in the root layout; keep it in step with the chosen language.
  useEffect(() => {
    document.documentElement.lang = current;
  }, [current]);

  useEffect(() => {
    if (!open) return;
    root.current?.querySelector<HTMLButtonElement>('[aria-checked="true"]')?.focus();
    const away = (e: Event) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener("mousedown", away);
    document.addEventListener("touchstart", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("touchstart", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  function choose(l: Locale) {
    setOpen(false);
    button.current?.focus();
    if (l === current) return;
    saveChoice(l);
    start(() => router.refresh());
  }

  function onMenuKey(e: React.KeyboardEvent) {
    const items = [...(root.current?.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]') ?? [])];
    const i = items.indexOf(document.activeElement as HTMLButtonElement);
    const go = (n: number) => {
      e.preventDefault();
      items[(n + items.length) % items.length]?.focus();
    };
    if (e.key === "ArrowDown") go(i + 1);
    else if (e.key === "ArrowUp") go(i - 1);
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(items.length - 1);
    else if (e.key === "Tab") setOpen(false);
  }

  return (
    <div ref={root} className={`relative ${className}`}>
      <button
        ref={button}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={`Language / ภาษา: ${NAMES[current]}`}
        onClick={() => setOpen((o) => !o)}
        className={`inline-flex h-11 min-w-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-2.5 text-sm font-semibold text-muted-foreground ring-1 ring-border transition-colors hover:bg-violet-50 hover:text-primary focus-visible:outline-2 focus-visible:outline-primary ${
          pending ? "opacity-60" : ""
        }`}
      >
        <Globe className="size-[18px]" aria-hidden />
        <span className="hidden sm:inline">{SHORT[current]}</span>
      </button>
      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label="Language / ภาษา"
          onKeyDown={onMenuKey}
          className="absolute right-0 top-full z-50 mt-2 w-44 rounded-xl border border-black/10 bg-white p-1 text-ink shadow-xl"
        >
          {LOCALES.map((l) => (
            <button
              key={l}
              type="button"
              role="menuitemradio"
              aria-checked={l === current}
              lang={l}
              onClick={() => choose(l)}
              className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium hover:bg-slate-100 focus-visible:bg-slate-100 focus-visible:outline-none"
            >
              {NAMES[l]}
              {l === current && <Check className="size-4 text-primary" aria-hidden />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
