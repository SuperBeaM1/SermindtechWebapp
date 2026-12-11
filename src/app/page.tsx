import Link from "next/link";
import { ShieldCheck, Zap, ClipboardList, GraduationCap, ArrowRight } from "lucide-react";
import { paymentMode } from "@/lib/payment-config";
import { ClosingCta, EscrowSection, FaqSection, HowItWorks, JobCategories } from "@/components/HomeSections";
import { SLOGAN } from "@/components/Logo";
import { PublicFooter, PublicHeader } from "@/components/PublicChrome";
import { SignedInRedirect } from "@/components/SignedInRedirect";
import { chipTone } from "@/components/tones";
import { getI18n } from "@/i18n/server";

// The language comes from a cookie: render per request.
export const instant = false;

const features = [
  { slug: "express", icon: Zap, title: "โหมดเรียกด่วน", text: "เจอช่างใกล้คุณที่สุดแบบเรียลไทม์ พร้อมเข้างานตรงเวลานัด" },
  { slug: "project", icon: ClipboardList, title: "โหมดประกาศงาน", text: "ลงงานโครงการระยะยาว แล้วเลือกช่างที่ใช่จากผู้สมัครได้ด้วยตัวเอง" },
  { slug: "escrow", icon: ShieldCheck, title: "ระบบพักเงินกลาง", text: "เงินของคุณถูกพักไว้อย่างปลอดภัย โอนให้ช่างเมื่อคุณยืนยันว่างานเสร็จเท่านั้น" },
  { slug: "vetted", icon: GraduationCap, title: "ช่างรุ่นใหม่ผ่านการคัดกรอง", text: "ยืนยันตัวตนด้วยบัตรนักศึกษาหรือบัตรวิศวกร พร้อมผลงานและรีวิวจริงให้ดูก่อนจ้าง" },
];

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: `SermindTech | ${t("ศูนย์รวมช่าง เซอมายเทค")} ${t(SLOGAN)}` };
}

// SignedInRedirect sends signed-in visitors to /dashboard.
export default async function Home() {
  const { locale, t } = await getI18n();
  return (
    <div className="aurora-bg flex min-h-dvh flex-col text-foreground">
      <SignedInRedirect />
      <PublicHeader t={t} locale={locale} />

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-4 py-12 sm:px-8">
        <p className="inline-flex w-fit items-center rounded-full bg-white px-3.5 py-1.5 text-sm font-semibold tracking-wide text-cyan-800 ring-1 ring-cyan-200">{t(SLOGAN)}</p>
        <h1 className="mt-3 max-w-3xl text-4xl font-bold leading-tight sm:text-6xl">
          {t("ศูนย์รวมช่าง")} <span className="brand-text">{t("เซอมายเทค")}</span>
        </h1>
        <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted-foreground">
          {t(
            "เชื่อมคุณกับช่างรุ่นใหม่คุณภาพ ทั้งนักเรียน นักศึกษา และวิศวกรจบใหม่ที่ผ่านการยืนยันตัวตน เรียกได้ไว ดูแลด้วยใจ ปลอดภัยด้วยระบบพักเงินกลาง และจ่ายเมื่องานเสร็จจริงเท่านั้น",
          )}
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/register"
            className="btn-brand inline-flex h-12 items-center justify-center gap-2 rounded-xl px-6 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            {t("สมัครสมาชิกฟรี")} <ArrowRight className="size-5" aria-hidden />
          </Link>
          <Link
            href="/login"
            className="btn-outline inline-flex h-12 items-center justify-center rounded-xl px-6 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            {t("ฉันมีบัญชีแล้ว")}
          </Link>
        </div>

        <ul className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {features.map(({ slug, icon: Icon, title, text }, i) => (
            <li key={title}>
              <Link
                href={`/learn/${slug}`}
                className="surface group flex h-full flex-col rounded-2xl p-5 transition-transform hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <span className={`${chipTone(i)} size-11`}>
                  <Icon className="size-5" aria-hidden />
                </span>
                <h2 className="mt-4 font-semibold">{t(title)}</h2>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{t(text)}</p>
                <span className="mt-auto inline-flex items-center gap-1 pt-4 text-sm font-semibold text-primary">
                  {t("ดูรายละเอียด")} <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
                </span>
              </Link>
            </li>
          ))}
        </ul>

        <HowItWorks t={t} />
        <JobCategories t={t} />
        <EscrowSection t={t} live={paymentMode() === "live"} />
        <FaqSection t={t} live={paymentMode() === "live"} />
        <ClosingCta t={t} />
      </main>
      <PublicFooter t={t} />
    </div>
  );
}
