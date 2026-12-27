import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Gift,
  MapPin,
  ShieldCheck,
  Star,
  UserRound,
  Wrench,
  Zap,
  ClipboardList,
} from "lucide-react";
import { paymentMode } from "@/lib/payment-config";
import {
  ClosingCta,
  TechJoin,
  FaqSection,
  HowItWorks,
  JobCategories,
} from "@/components/HomeSections";
import { SLOGAN } from "@/components/Logo";
import { PublicFooter, PublicHeader } from "@/components/PublicChrome";
import { SignedInRedirect } from "@/components/SignedInRedirect";
import { HeroArt } from "@/components/home/HeroArt";
import { TopicArt } from "@/components/learn/LearnArt";
import type { Metadata } from "next";
import { chipTone } from "@/components/tones";
import { getI18n } from "@/i18n/server";
import { DISPATCH_MODE } from "@/lib/dispatch";

// The language comes from a cookie: render per request.
export const instant = false;

const features = [
  {
    slug: "express",
    icon: Zap,
    title: DISPATCH_MODE ? "ปรึกษาอาการก่อนซ่อม" : "โหมดเรียกด่วน",
    text: DISPATCH_MODE
      ? "เล่าอาการให้แอดมินฟังทางแชทหรือโทร ก่อนตัดสินใจซ่อม"
      : "เจอช่างใกล้คุณที่สุดแบบเรียลไทม์ พร้อมเข้างานตรงเวลานัด",
  },
  {
    slug: "project",
    icon: ClipboardList,
    title: DISPATCH_MODE ? "แอดมินจัดช่างให้" : "โหมดประกาศงาน",
    text: DISPATCH_MODE
      ? "แจ้งราคาและส่งรูปช่างให้คุณดูก่อนจ่าย ฟรีค่าเดินทาง 5 กม. แรก"
      : "ลงงานโครงการระยะยาว แล้วเลือกช่างที่ใช่จากผู้สมัครได้ด้วยตัวเอง",
  },
  {
    slug: "vetted",
    icon: ShieldCheck,
    title: "ช่างผ่านการคัดกรอง",
    text: "ทีมงานตรวจบัตรประชาชนและเอกสารของช่างทุกคน พร้อมผลงานและรีวิวจริงให้ดูก่อนจ้าง",
  },
];

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: `SermindTech | ${t("ศูนย์รวมช่าง เซอมายเทค")} ${t(SLOGAN)}`, alternates: { canonical: "/" } };
}

const trust = [
  { icon: Gift, text: DISPATCH_MODE ? "ปรึกษาอาการฟรี" : "สมัครและลงงานฟรี" },
  { icon: BadgeCheck, text: "ทีมงานตรวจเอกสารช่าง" },
  { icon: MapPin, text: "ฟรีค่าเดินทาง 5 กม. แรก" },
  { icon: Star, text: "ดูรูปและรีวิวช่างก่อนตัดสินใจ" },
];

// SignedInRedirect sends signed-in visitors to /dashboard.
export default async function Home() {
  const { locale, t } = await getI18n();
  return (
    <div className="aurora-bg flex min-h-dvh flex-col text-foreground">
      <SignedInRedirect />
      <PublicHeader t={t} locale={locale} />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-6 pt-4 sm:px-8 sm:pt-8">
        <section className="grid items-center gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-6">
          <div>
            <p className="inline-flex w-fit items-center rounded-full bg-white px-3.5 py-1.5 text-sm font-semibold tracking-wide text-cyan-800 ring-1 ring-cyan-200">
              {t(SLOGAN)}
            </p>
            <h1 className="mt-3 max-w-3xl text-4xl font-bold leading-tight sm:text-5xl xl:text-6xl">
              {t("ศูนย์รวมช่าง")}{" "}
              <span className="brand-text whitespace-nowrap">
                {t("เซอมายเทค")}
              </span>
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted-foreground">
              {DISPATCH_MODE
                ? t("ศูนย์บริการช่างออนไลน์ เล่าอาการให้เราฟัง แอดมินจัดช่างที่ผ่านการคัดกรองให้ แจ้งราคาก่อนคุณจ่าย และฟรีค่าเดินทาง 5 กม. แรก")
                : t("เชื่อมคุณกับช่างคุณภาพที่ผ่านการยืนยันตัวตน เรียกได้ไว ดูแลด้วยใจ และจ่ายเมื่องานเสร็จจริงเท่านั้น")}
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                href={DISPATCH_MODE ? "/jobs/new" : "/register"}
                className="btn-brand inline-flex h-12 items-center justify-center gap-2 rounded-xl px-6 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                {DISPATCH_MODE ? t("แจ้งซ่อม / ปรึกษาอาการ") : t("สมัครสมาชิกฟรี")} <ArrowRight className="size-5" aria-hidden />
              </Link>
            </div>
            <p className="mt-6 text-sm font-semibold text-muted-foreground">{t("มีบัญชีแล้ว? เข้าสู่ระบบ")}</p>
            <div className="mt-2 grid gap-3 sm:grid-cols-2 sm:max-w-lg">
              <Link
                href="/login"
                className="btn-outline inline-flex h-12 items-center justify-center gap-2 rounded-xl px-5 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <UserRound className="size-5" aria-hidden /> {t("สำหรับผู้ใช้บริการ")}
              </Link>
              <Link
                href="/login/technician"
                className="h-12 gap-2 px-5 inline-flex items-center justify-center rounded-xl bg-ink font-semibold text-white shadow-[0_3px_0_#000] transition-transform active:translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <Wrench className="size-5" aria-hidden /> {t("สำหรับช่าง")}
              </Link>
            </div>
          </div>
          <HeroArt />
        </section>

        <ul className="surface mt-10 grid grid-cols-2 gap-x-4 gap-y-3 rounded-2xl p-4 lg:grid-cols-4">
          {trust.map(({ icon: Icon, text }, i) => (
            <li key={text} className="flex items-center gap-3">
              <span className={`${chipTone(i)} size-10 shrink-0`}>
                <Icon className="size-5" aria-hidden />
              </span>
              <span className="text-sm font-semibold leading-snug">
                {t(text)}
              </span>
            </li>
          ))}
        </ul>

        <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(({ slug, icon: Icon, title, text }, i) => (
            <li key={title}>
              <Link
                href={`/learn/${slug}`}
                className="surface group flex h-full flex-col overflow-hidden rounded-2xl transition-all duration-200 hover:-translate-y-1 hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <TopicArt slug={slug} className="!rounded-none !ring-0" />
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center gap-2.5">
                    <span className={`${chipTone(i)} size-9 shrink-0`}>
                      <Icon className="size-4" aria-hidden />
                    </span>
                    <h2 className="font-semibold leading-snug">{t(title)}</h2>
                  </div>
                  <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                    {t(text)}
                  </p>
                  <span className="mt-auto inline-flex items-center gap-1 pt-4 text-sm font-semibold text-primary">
                    {t("ดูรายละเอียด")}{" "}
                    <ArrowRight
                      className="size-4 transition-transform group-hover:translate-x-1"
                      aria-hidden
                    />
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>

        <HowItWorks t={t} />
        <JobCategories t={t} />
        {DISPATCH_MODE && <TechJoin t={t} />}
        <FaqSection t={t} live={paymentMode() === "live"} />
        <ClosingCta t={t} />
      </main>
      <PublicFooter t={t} />
    </div>
  );
}
