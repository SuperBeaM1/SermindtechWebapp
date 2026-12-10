import Link from "next/link";
import { Logo } from "./Logo";
import { LanguageSwitcher } from "./LanguageSwitcher";
import type { Locale } from "@/i18n/core";

type T = (key: string) => string;
const focus = "focus-visible:outline-2 focus-visible:outline-cyan-300";

/** Header for the public pages (home, about): logo, about link, language switcher, sign in. */
export function PublicHeader({ t, locale }: { t: T; locale: Locale }) {
  return (
    <header className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-5 sm:px-8">
      <Link href="/" className={`rounded-lg ${focus}`}>
        <Logo dark size={40} />
      </Link>
      <nav className="flex flex-wrap items-center gap-2 sm:gap-3">
        <Link href="/about" className={`inline-flex min-h-11 items-center rounded-xl px-3 text-sm font-semibold text-slate-200 hover:text-white ${focus}`}>
          {t("เกี่ยวกับเรา")}
        </Link>
        <LanguageSwitcher current={locale} />
        <Link
          href="/login"
          className={`inline-flex min-h-11 items-center rounded-xl px-4 text-sm font-semibold text-white ring-1 ring-white/25 transition-colors hover:bg-white/10 ${focus}`}
        >
          {t("เข้าสู่ระบบ")}
        </Link>
      </nav>
    </header>
  );
}

export function PublicFooter({ t }: { t: T }) {
  const link = `hover:text-white ${focus}`;
  return (
    <footer className="mx-auto flex w-full max-w-6xl flex-wrap gap-x-6 gap-y-2 px-4 pb-10 text-sm text-slate-400 sm:px-8">
      <span>© SermindTech</span>
      <Link href="/about" className={link}>
        {t("เกี่ยวกับเรา")}
      </Link>
      <Link href="/terms" className={link}>
        {t("ข้อตกลงการใช้งาน")}
      </Link>
      <Link href="/privacy" className={link}>
        {t("นโยบายความเป็นส่วนตัว")}
      </Link>
    </footer>
  );
}
