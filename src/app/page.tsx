import Link from "next/link";
import { ShieldCheck, Zap, ClipboardList, GraduationCap, ArrowRight } from "lucide-react";
import { paymentMode } from "@/lib/payment-config";
import { ClosingCta, EscrowSection, FaqSection, HowItWorks, JobCategories } from "@/components/HomeSections";
import { SLOGAN } from "@/components/Logo";
import { PublicFooter, PublicHeader } from "@/components/PublicChrome";
import { SignedInRedirect } from "@/components/SignedInRedirect";
import { getI18n } from "@/i18n/server";

// The language comes from a cookie: render per request.
export const instant = false;

const features = [
  { icon: Zap, title: "โหมดเรียกด่วน", text: "เจอช่างใกล้คุณที่สุดแบบเรียลไทม์ พร้อมเข้างานตรงเวลานัด" },
  { icon: ClipboardList, title: "โหมดประกาศงาน", text: "ลงงานโครงการระยะยาว แล้วเลือกช่างที่ใช่จากผู้สมัครได้ด้วยตัวเอง" },
  { icon: ShieldCheck, title: "ระบบพักเงินกลาง", text: "เงินของคุณถูกพักไว้อย่างปลอดภัย โอนให้ช่างเมื่อคุณยืนยันว่างานเสร็จเท่านั้น" },
  { icon: GraduationCap, title: "ช่างรุ่นใหม่ผ่านการคัดกรอง", text: "ยืนยันตัวตนด้วยบัตรนักศึกษาหรือบัตรวิศวกร พร้อมผลงานและรีวิวจริงให้ดูก่อนจ้าง" },
];

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: `SermindTech | ${t("ศูนย์รวมช่าง เซอมายเทค")} ${t(SLOGAN)}` };
}

// SignedInRedirect sends signed-in visitors to /dashboard.
export default async function Home() {
  const { locale, t } = await getI18n();
  return (
    <div className="ink-bg flex min-h-dvh flex-col text-white">
      <SignedInRedirect />
      <PublicHeader t={t} locale={locale} />

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-4 py-12 sm:px-8">
        <p className="text-sm font-semibold tracking-wide text-cyan-300">{t(SLOGAN)}</p>
        <h1 className="mt-3 max-w-3xl text-4xl font-bold leading-tight sm:text-6xl">
          {t("ศูนย์รวมช่าง")} <span className="brand-text">{t("เซอมายเทค")}</span>
        </h1>
        <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate-300">
          {t(
            "เชื่อมคุณกับช่างรุ่นใหม่คุณภาพ ทั้งนักเรียน นักศึกษา และวิศวกรจบใหม่ที่ผ่านการยืนยันตัวตน เรียกได้ไว ดูแลด้วยใจ ปลอดภัยด้วยระบบพักเงินกลาง และจ่ายเมื่องานเสร็จจริงเท่านั้น",
          )}
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/register"
            className="brand-gradient inline-flex h-12 items-center justify-center gap-2 rounded-xl px-6 font-semibold text-white shadow-lg shadow-violet-900/40 transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
          >
            {t("สมัครสมาชิกฟรี")} <ArrowRight className="size-5" aria-hidden />
          </Link>
          <Link
            href="/login"
            className="inline-flex h-12 items-center justify-center rounded-xl bg-white/10 px-6 font-semibold text-white ring-1 ring-white/20 transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-cyan-300"
          >
            {t("ฉันมีบัญชีแล้ว")}
          </Link>
        </div>

        <ul className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {features.map(({ icon: Icon, title, text }) => (
            <li key={title} className="rounded-2xl bg-white/[0.06] p-5 ring-1 ring-white/10 backdrop-blur">
              <Icon className="size-6 text-cyan-300" aria-hidden />
              <h2 className="mt-3 font-semibold">{t(title)}</h2>
              <p className="mt-1 text-sm leading-relaxed text-slate-400">{t(text)}</p>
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
