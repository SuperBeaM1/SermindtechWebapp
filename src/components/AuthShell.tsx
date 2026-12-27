import Link from "next/link";
import { ShieldCheck, Briefcase, Wallet, Star, MessageCircle, MapPin } from "lucide-react";
import { Logo, SLOGAN } from "./Logo";
import { LanguageMenu } from "./LanguageMenu";
import { HeroArt } from "./home/HeroArt";
import { chipTone } from "./tones";
import { I18nProvider } from "@/i18n/client";
import { getI18n } from "@/i18n/server";

const points = [
  { icon: MessageCircle, title: "ปรึกษาอาการฟรี", text: "เล่าอาการให้แอดมินฟังทางแชทหรือโทร" },
  { icon: ShieldCheck, title: "แจ้งราคาก่อนจ่ายทุกครั้ง", text: "ช่างได้รับเงินเมื่อคุณยืนยันว่างานเสร็จเท่านั้น" },
  { icon: MapPin, title: "ฟรีค่าเดินทาง 5 กม. แรก", text: "ดูรูปและรีวิวช่างก่อนตัดสินใจ" },
];

const techPoints = [
  { icon: Briefcase, title: "รับงานจากแอดมิน", text: "แอดมินจัดงานที่ตรงกับทักษะและใกล้คุณ" },
  { icon: Wallet, title: "รับเงินเข้ากระเป๋า", text: "เงินเข้าหลังลูกค้ายืนยันว่างานเสร็จ" },
  { icon: Star, title: "สะสมรีวิวและผลงาน", text: "ทุกงานที่เสร็จช่วยให้ได้งานต่อ" },
];

/** variant "technician" switches the whole screen to the dark technician theme. */
export async function AuthShell({ children, variant = "customer" }: { children: React.ReactNode; variant?: "customer" | "technician" }) {
  const { locale, messages, t } = await getI18n();
  const tech = variant === "technician";
  const list = tech ? techPoints : points;
  return (
    <div className={`flex min-h-dvh flex-col bg-background text-foreground lg:flex-row ${tech ? "theme-tech" : ""}`}>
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
          {tech && (
            <p className="mt-3 inline-flex rounded-full bg-white/10 px-3 py-1 text-sm font-semibold ring-1 ring-white/20">{t("สำหรับช่าง")}</p>
          )}
          <p className="mt-4 max-w-sm text-base leading-relaxed text-muted-foreground">
            {tech
              ? t("เข้าสู่ระบบเพื่อดูงานที่ได้รับ คุยกับลูกค้า และติดตามรายได้ของคุณ")
              : t("บริการด้วยใจ ครบจบที่เดียว ตั้งแต่แจ้งอาการ นัดช่าง จนงานเสร็จ")}
          </p>
          <div className={`mt-6 hidden ${tech ? "" : "[@media(min-height:880px)]:block"}`}>
            <div className="relative mx-auto h-[20.5rem] w-full max-w-[26rem]">
              <div className="absolute left-1/2 top-0 w-[26rem] origin-top -translate-x-1/2 scale-[0.8]">
                <HeroArt />
              </div>
            </div>
            <ul className="mt-5 flex flex-wrap gap-2">
              {list.map(({ icon: Icon, title }, i) => (
                <li key={title} className="surface flex items-center gap-2 rounded-full py-1.5 pl-1.5 pr-3.5 text-sm font-medium">
                  <span className={`${chipTone(i)} size-7 !rounded-full`}>
                    <Icon className="size-3.5" aria-hidden />
                  </span>
                  {t(title)}
                </li>
              ))}
            </ul>
          </div>
          <ul className={`mt-10 space-y-5 ${tech ? "" : "[@media(min-height:880px)]:hidden"}`}>
            {list.map(({ icon: Icon, title, text }, i) => (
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
      <main className="relative flex flex-1 items-start justify-center overflow-hidden px-4 py-8 sm:items-center sm:px-8 sm:py-12">
        <span aria-hidden className={`pointer-events-none absolute -right-28 -top-28 size-80 rounded-full bg-gradient-to-br blur-3xl ${tech ? "from-fuchsia-500/20 to-violet-500/10" : "from-fuchsia-200/60 to-violet-200/40"}`} />
        <span aria-hidden className={`pointer-events-none absolute -bottom-28 -left-20 size-72 rounded-full bg-gradient-to-tr blur-3xl ${tech ? "from-cyan-500/20 to-indigo-500/10" : "from-cyan-200/60 to-indigo-200/30"}`} />
        <div className="surface relative w-full max-w-md rounded-3xl p-6 sm:p-9">
          <I18nProvider locale={locale} messages={messages}>
            {children}
          </I18nProvider>
        </div>
      </main>
    </div>
  );
}
