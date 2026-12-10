import Link from "next/link";
import { ArrowLeft, Info } from "lucide-react";
import { LanguageMenu } from "@/components/LanguageMenu";
import { Logo } from "@/components/Logo";
import { LEGAL_CONTACT_EMAIL, LEGAL_OPERATOR, TERMS_VERSION } from "@/lib/legal";
import { formatDate } from "@/i18n/core";
import { getI18n } from "@/i18n/server";

export async function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  const { t, locale } = await getI18n("legal");
  // The version string starts with the date the text last changed.
  const updated = formatDate(`${TERMS_VERSION.slice(0, 10)}T12:00:00Z`, locale, { dateStyle: "long" });
  return (
    <div className="min-h-dvh">
      <header className="ink-bg text-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-4 sm:px-8">
          <Link href="/" aria-label={t("หน้าแรก SermindTech")}>
            <Logo dark />
          </Link>
          <LanguageMenu current={locale} />
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-8">
        <Link href="/" className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
          <ArrowLeft className="size-4" aria-hidden /> {t("หน้าแรก")}
        </Link>
        <h1 className="mt-4 text-2xl font-bold text-foreground sm:text-3xl">{title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{t("ปรับปรุงล่าสุด {date}", { date: updated })}</p>
        {locale !== "th" && (
          <p role="note" className="mt-5 flex items-start gap-2.5 rounded-xl bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-900 ring-1 ring-amber-200">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>{t("คำแปลนี้จัดทำเพื่อความสะดวกของผู้ใช้ หากข้อความไม่ตรงกันหรือไม่ชัดเจน ให้ถือตามฉบับภาษาไทย")}</span>
          </p>
        )}
        <article className="legal mt-8 space-y-8 text-[15px] leading-7 text-foreground">{children}</article>
        <p className="mt-12 border-t border-border pt-6 text-sm text-muted-foreground">
          {t("ผู้ให้บริการ")}: {LEGAL_OPERATOR}
          {LEGAL_CONTACT_EMAIL && (
            <>
              {" "}
              · {t("ติดต่อ")}{" "}
              <a href={`mailto:${LEGAL_CONTACT_EMAIL}`} className="font-semibold text-primary hover:underline">
                {LEGAL_CONTACT_EMAIL}
              </a>
            </>
          )}
        </p>
        <nav aria-label={t("เอกสารทางกฎหมาย")} className="mt-3 flex gap-4 text-sm">
          <Link href="/terms" className="font-semibold text-primary hover:underline">
            {t("ข้อตกลงการใช้งาน")}
          </Link>
          <Link href="/privacy" className="font-semibold text-primary hover:underline">
            {t("นโยบายความเป็นส่วนตัว")}
          </Link>
        </nav>
      </main>
    </div>
  );
}

export function Section({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={`s${n}`}>
      <h2 id={`s${n}`} className="text-lg font-semibold text-foreground">
        {n}. {title}
      </h2>
      <div className="mt-2 space-y-3 text-foreground/90 [&_li]:ml-5 [&_li]:list-disc [&_li]:pl-1 [&_ul]:space-y-1.5">
        {children}
      </div>
    </section>
  );
}
