"use client";

import { useRouter } from "next/navigation";
import { useEffect, useTransition } from "react";
import { LANG_COOKIE, LOCALE_LABELS, LOCALES, type Locale } from "@/i18n/core";

/** TH / EN / ລາວ / မြန်မာ pills. Saves the choice in a cookie and re-renders the page. */
export function LanguageSwitcher({ current }: { current: Locale }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  // <html lang> is static Thai; set the real language so fonts, line height and screen readers follow it.
  useEffect(() => {
    document.documentElement.lang = current;
  }, [current]);
  return (
    <div
      role="group"
      aria-label="Language / ภาษา"
      className={`inline-flex rounded-xl bg-white/10 p-1 ring-1 ring-white/15 ${pending ? "opacity-70" : ""}`}
    >
      {LOCALES.map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          aria-pressed={l === current}
          disabled={pending}
          onClick={() => {
            document.cookie = `${LANG_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
            start(() => router.refresh());
          }}
          className={`min-h-9 min-w-10 cursor-pointer rounded-lg px-2.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-cyan-300 ${
            l === current ? "bg-white text-ink shadow-sm" : "text-white/80 hover:bg-white/10 hover:text-white"
          }`}
        >
          {LOCALE_LABELS[l]}
        </button>
      ))}
    </div>
  );
}
