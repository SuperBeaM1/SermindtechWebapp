import Link from "next/link";
import { ShieldCheck, Zap, Briefcase } from "lucide-react";
import { Logo, SLOGAN } from "./Logo";
import { LanguageMenu } from "./LanguageMenu";
import { chipTone } from "./tones";
import { I18nProvider } from "@/i18n/client";
import { getI18n } from "@/i18n/server";

const points = [
  { icon: Zap, title: "เรียกช่างด่วน", text: "หาช่างใกล้คุณแบบเรียลไทม์" },
  { icon: ShieldCheck, title: "ปลอดภัยด้วยระบบพักเงินกลาง", text: "จ่ายช่างเมื่องานเสร็จเท่านั้น" },
  { icon: Briefcase, title: "ช่างรุ่นใหม่มีรายได้", text: "สะสมผลงานเป็นพอร์ตโฟลิโอ" },
];

export async function AuthShell({ children }: { children: React.ReactNode }) {
  const { locale, messages, t } = await getI18n();
  return (
    <div className="flex min-h-dvh flex-col lg:flex-row">
      <aside className="aurora-panel topline relative border-b border-border px-4 py-6 text-foreground sm:px-8 lg:flex lg:w-[44%] lg:flex-col lg:justify-between lg:border-b-0 lg:border-r lg:p-12">
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
          <Link href="/" className="inline-block rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">
            <Logo size={40} tagline={t(SLOGAN)} />
          </Link>
          <LanguageMenu current={locale} />
        </div>
        <div className="relative z-10 hidden lg:block">
          <h2 className="text-4xl font-bold leading-tight">
            {t("ศูนย์รวมช่าง")}
            <br />
            <span className="brand-text">{t("เซอมายเทค")}</span>
          </h2>
          <p className="mt-4 max-w-sm text-base leading-relaxed text-muted-foreground">
            {t("บริการด้วยใจ ครบจบที่เดียว ตั้งแต่หาช่าง นัดงาน จนจ่ายเงินอย่างปลอดภัย")}
          </p>
          <ul className="mt-10 space-y-5">
            {points.map(({ icon: Icon, title, text }, i) => (
              <li key={title} className="flex gap-4">
                <span className={`${chipTone(i)} size-11 shrink-0`}>
                  <Icon className="size-5" aria-hidden />
                </span>
                <span>
                  <span className="block font-semibold">{t(title)}</span>
                  <span className="block text-sm text-muted-foreground">{t(text)}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative z-10 hidden gap-4 text-xs text-muted-foreground lg:flex">
          <span>© SermindTech</span>
          <Link href="/terms" className="hover:text-primary">
            {t("ข้อตกลงการใช้งาน")}
          </Link>
          <Link href="/privacy" className="hover:text-primary">
            {t("นโยบายความเป็นส่วนตัว")}
          </Link>
        </p>
      </aside>
      <main className="flex flex-1 items-start justify-center px-4 py-8 sm:items-center sm:px-8 sm:py-12">
        <div className="w-full max-w-md">
          <I18nProvider locale={locale} messages={messages}>
            {children}
          </I18nProvider>
        </div>
      </main>
    </div>
  );
}
