import Link from "next/link";
import { Logo } from "./Logo";
import { LanguageMenu } from "./LanguageMenu";
import type { Locale } from "@/i18n/core";

type T = (key: string) => string;
const focus = "focus-visible:outline-2 focus-visible:outline-primary";

/** Header for the public pages (home, about): logo, about link, language switcher, sign in. */
export function PublicHeader({ t, locale }: { t: T; locale: Locale }) {
  return (
    <header className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-5 sm:px-8">
      <Link href="/" className={`rounded-lg ${focus}`}>
        <Logo size={40} />
      </Link>
      <nav className="flex flex-wrap items-center gap-2 sm:gap-3">
        <Link href="/about" className={`inline-flex min-h-11 items-center rounded-xl px-3 text-sm font-semibold text-muted-foreground hover:text-primary ${focus}`}>
          {t("เกี่ยวกับเรา")}
        </Link>
        <LanguageMenu current={locale} />
        <Link
          href="/login"
          className={`inline-flex min-h-11 items-center justify-center btn-outline rounded-xl px-4 text-sm font-semibold sm:w-40 ${focus}`}
        >
          <span className="sm:hidden">{t("เข้าสู่ระบบ")}</span>
          <span className="hidden sm:inline">{t("สำหรับผู้ใช้บริการ")}</span>
        </Link>
        <Link href="/login/technician" className={`min-h-11 w-40 px-4 text-sm hidden sm:inline-flex items-center justify-center rounded-xl bg-ink font-semibold text-white shadow-[0_3px_0_#000] transition-transform active:translate-y-0.5 ${focus}`}>
          {t("สำหรับช่าง")}
        </Link>
      </nav>
    </header>
  );
}

export function PublicFooter({ t }: { t: T }) {
  const link = `hover:text-primary ${focus}`;
  return (
    <footer className="mx-auto flex w-full max-w-6xl flex-wrap gap-x-6 gap-y-2 px-4 pb-10 text-sm text-muted-foreground sm:px-8">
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
