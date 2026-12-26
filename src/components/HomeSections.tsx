import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  ChevronDown,
  Wallet,
  Wrench,
  Zap,
} from "lucide-react";
import { FaqArt } from "./home/HeroArt";
import { TopicArt } from "./learn/LearnArt";
import { SKILL_ART } from "./category-art";
import { RoleSteps } from "./RoleSteps";
import { toneName } from "./tones";
import { SKILLS } from "@/lib/technician";
import { DISPATCH_MODE, OPEN_CATEGORIES, TRAVEL_BAHT_PER_KM, TRAVEL_FREE_KM } from "@/lib/dispatch";

// Sections of the public home page below the hero. Text is Thai keys passed through t() (see src/i18n/core.ts).
type T = (key: string, vars?: Record<string, string | number>) => string;

const card = "surface rounded-2xl";

function SectionHead({
  id,
  title,
  sub,
}: {
  id: string;
  title: string;
  sub?: string;
}) {
  return (
    <header className="max-w-2xl">
      <h2 id={id} className="text-2xl font-bold sm:text-3xl">
        {title}
      </h2>
      {sub && (
        <p className="mt-2 leading-relaxed text-muted-foreground">{sub}</p>
      )}
    </header>
  );
}

export function HowItWorks({ t }: { t: T }) {
  const tabs = [
    {
      id: "customer",
      label: t("สำหรับผู้ใช้บริการ"),
      steps: [
        {
          href: "/learn/c-post",
          art: <TopicArt slug="c-post" className="!rounded-none !ring-0" />,
          title: DISPATCH_MODE ? t("ลงทะเบียนและแจ้งอาการ") : t("สมัครและลงงาน"),
          text: DISPATCH_MODE
            ? t("ลงทะเบียนฟรีด้วยเบอร์มือถือและอีเมล แล้วเล่าอาการพร้อมรูปถ่าย เลือกได้ว่าจะแชทในเว็บหรือให้แอดมินโทรกลับ")
            : t(
                "สมัครฟรีด้วยเบอร์มือถือและอีเมล แล้วลงงานแบบเรียกด่วนหรือประกาศงาน พร้อมรายละเอียดและรูปภาพ",
              ),
        },
        {
          href: "/learn/c-choose",
          art: <TopicArt slug="c-choose" className="!rounded-none !ring-0" />,
          title: DISPATCH_MODE ? t("แอดมินจัดช่างและแจ้งราคา") : t("เลือกช่างที่ใช่"),
          text: DISPATCH_MODE
            ? t("แอดมินคุยอาการ แล้วส่งราคาพร้อมรูปและโปรไฟล์ช่างให้คุณดูก่อน ฟรีค่าเดินทาง {free} กม. แรก", { free: TRAVEL_FREE_KM })
            : t("ช่างส่งราคามาให้ ดูโปรไฟล์ ผลงาน และรีวิว แล้วเลือกคนที่ถูกใจ"),
        },
        {
          href: "/learn/c-pay",
          art: <TopicArt slug="c-pay" className="!rounded-none !ring-0" />,
          title: t("ชำระเงินตามราคาที่ตกลง"),
          text: t("จ่ายผ่าน QR พร้อมเพย์ ช่างได้รับเงินหลังคุณยืนยันว่างานเสร็จ"),
        },
        {
          href: "/learn/c-confirm",
          art: <TopicArt slug="c-confirm" className="!rounded-none !ring-0" />,
          title: t("ตรวจงานและกดยืนยัน"),
          text: t("เมื่องานเรียบร้อย กดยืนยันเพื่อโอนเงินให้ช่าง แล้วให้คะแนนรีวิว"),
        },
      ],
    },
    {
      id: "technician",
      label: t("สำหรับช่าง"),
      steps: [
        {
          href: "/learn/t-verify",
          art: <TopicArt slug="t-verify" className="!rounded-none !ring-0" />,
          title: t("สมัครและยืนยันตัวตน"),
          text: t(
            "กรอกประวัติ ทักษะ และใบรับรอง แล้วส่งบัตรประชาชน วุฒิการศึกษา หรือใบอนุญาตวิชาชีพให้ทีมงานตรวจสอบ",
          ),
        },
        {
          href: "/learn/t-offer",
          art: <TopicArt slug="t-offer" className="!rounded-none !ring-0" />,
          title: DISPATCH_MODE ? t("รับงานจากแอดมิน") : t("ดูงานและเสนอราคา"),
          text: DISPATCH_MODE
            ? t("แอดมินโทรหาคุณก่อนมอบงานที่ตรงกับทักษะ ตั้งตำแหน่งและรูปโปรไฟล์ไว้ เพื่อให้แอดมินจัดงานใกล้คุณได้")
            : t("ดูงานใกล้คุณที่ตรงกับทักษะ แล้วเสนอราคาพร้อมข้อความแนะนำตัว"),
        },
        {
          href: "/learn/t-work",
          art: <TopicArt slug="t-work" className="!rounded-none !ring-0" />,
          title: t("ทำงานเมื่อได้รับเลือก"),
          text: t(
            "เมื่อลูกค้าเลือกคุณและชำระเงินเข้าระบบ เริ่มงานได้อย่างสบายใจ และคุยรายละเอียดกับลูกค้าผ่านแชทในหน้างาน",
          ),
        },
        {
          href: "/learn/t-paid",
          art: <TopicArt slug="t-paid" className="!rounded-none !ring-0" />,
          title: t("รับเงินเข้ากระเป๋า"),
          text: t(
            "ลูกค้ายืนยันงานเสร็จ ส่วนแบ่งของคุณเข้ากระเป๋า แล้วถอนเข้าบัญชีธนาคารของคุณได้",
          ),
        },
      ],
    },
  ];
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-title"
      className="mt-20 scroll-mt-8"
    >
      <SectionHead
        id="how-title"
        title={t("เริ่มใช้งานอย่างไร")}
        sub={t("เลือกบทบาทของคุณ เพื่อดูขั้นตอนตั้งแต่สมัครจนจบงาน")}
      />
      <RoleSteps tabs={tabs} label={t("เลือกบทบาท")} more={t("ดูรายละเอียด")} />
    </section>
  );
}

export function JobCategories({ t }: { t: T }) {
  return (
    <section aria-labelledby="cat-title" className="mt-20">
      <SectionHead
        id="cat-title"
        title={DISPATCH_MODE ? t("งานที่เปิดให้บริการตอนนี้") : t("รองรับงานช่างหลากหลายประเภท")}
        sub={DISPATCH_MODE ? t("ตอนนี้เปิดรับงานซ่อมคอมพิวเตอร์ / IT และงานเขียนเว็บ / แอป หมวดอื่นจะเปิดเพิ่มเร็วๆ นี้") : t("ลงงานได้ใน {n} หมวดหลัก ตั้งแต่ซ่อมเล็กในบ้านจนถึงงานโครงการ", {
          n: SKILLS.length,
        })}
      />
      <ul className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
        {(DISPATCH_MODE ? OPEN_CATEGORIES : [...SKILLS]).map((k, i) => {
          const { icon: Icon, extras, wide, note } = SKILL_ART[k as (typeof SKILLS)[number]];
          return (
            <li
              key={k}
              className={`group surface overflow-hidden rounded-2xl transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg ${wide ? "col-span-2" : ""}`}
            >
              <div
                className={`cat-art cat-${toneName(i)} ${wide ? "cat-wide" : ""}`}
                aria-hidden
              >
                <span className="cat-ring" />
                <span className="cat-main">
                  <Icon className="size-8" />
                </span>
                {extras.map((E, n) => (
                  <span key={n} className={`cat-mini cat-mini-${"abc"[n]}`}>
                    <E className="size-4" />
                  </span>
                ))}
              </div>
              <div className="px-4 py-3">
                <h3 className="text-sm font-semibold leading-snug">{t(k)}</h3>
                {note && (
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    {t(note)}
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function TechJoin({ t }: { t: T }) {
  return (
    <section aria-labelledby="join-title" className="surface mt-20 grid items-center gap-6 rounded-3xl p-6 sm:p-8 md:grid-cols-[1fr_auto]">
      <div>
        <h2 id="join-title" className="text-2xl font-bold">
          {t("สมัครเป็นช่างกับเรา")}
        </h2>
        <p className="mt-2 max-w-2xl leading-relaxed text-muted-foreground">
          {t("ผู้มีทักษะงานช่าง อายุ 18 ปีขึ้นไป ยืนยันตัวตนแล้วรับงานจากแอดมิน รับเงินเข้ากระเป๋าหลังลูกค้ายืนยันงาน")}
        </p>
      </div>
      <div className="flex flex-col gap-3 sm:flex-row md:flex-col lg:flex-row">
        <Link
          href="/join"
          className="btn-outline inline-flex h-12 items-center justify-center rounded-xl px-6 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {t("สมัครเป็นช่าง")}
        </Link>
        <Link
          href="/login/technician"
          className="inline-flex h-12 items-center justify-center rounded-xl bg-ink px-6 font-semibold text-white shadow-[0_3px_0_#000] transition-transform active:translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {t("เข้าสู่ระบบสำหรับช่าง")}
        </Link>
      </div>
    </section>
  );
}

export function FaqSection({ t, live = false }: { t: T; live?: boolean }) {
  const items = [
    live
      ? {
          q: t("ลูกค้าชำระเงินอย่างไร?"),
          a: DISPATCH_MODE
            ? t("หลังยืนยันราคา ระบบจะแสดง QR พร้อมเพย์ตามยอดรวม โอนเงินแล้วแนบสลิปในหน้างาน แอดมินตรวจสลิปแล้วแจ้งให้ช่างเริ่มงาน")
            : t(
            "หลังเลือกช่าง ระบบจะแสดง QR พร้อมเพย์ตามยอดงาน โอนเงินแล้วแนบสลิปในหน้างาน ระบบตรวจสลิปและพักเงินไว้ให้ ช่างเริ่มงานได้ทันทีที่ได้รับแจ้ง",
          ),
        }
      : {
          q: t("ตอนนี้ชำระเงินจริงได้แล้วหรือยัง?"),
          a: t(
            "ยังไม่ได้ ตอนนี้เป็นช่วงทดลองให้บริการ (beta) ระบบชำระเงินเป็นระบบจำลอง ยังไม่มีการตัดเงินจริง และเราจะแจ้งล่วงหน้าก่อนเปิดใช้ระบบชำระเงินจริง",
          ),
        },
    ...(DISPATCH_MODE
      ? [
          {
            q: t("ราคาคิดอย่างไร มีค่าเดินทางไหม?"),
            a: t(
              "แอดมินคุยอาการแล้วแจ้งค่าบริการก่อนคุณจ่าย ค่าเดินทางฟรี {free} กม. แรกนับจากตำแหน่งช่าง เกินจากนั้นกิโลละ {rate} บาท งานที่นำของไปส่งเองหรืองานเขียนเว็บไม่มีค่าเดินทาง",
              { free: TRAVEL_FREE_KM, rate: TRAVEL_BAHT_PER_KM },
            ),
          },
        ]
      : []),
    {
      q: t("ช่างยืนยันตัวตนอย่างไร?"),
      a: t(
        "ช่างส่งบัตรประชาชน วุฒิการศึกษา หรือใบอนุญาตวิชาชีพ ทีมงานตรวจสอบเอกสารตามที่ได้รับก่อนติดป้ายยืนยัน ป้ายนี้ไม่ใช่การรับประกันคุณภาพงาน จึงควรดูโปรไฟล์ ผลงาน และรีวิวประกอบด้วย",
      ),
    },
    {
      q: t("ถ้างานไม่เรียบร้อยต้องทำอย่างไร?"),
      a: t(
        "คุยกับช่างผ่านแชทในหน้างานก่อน หากตกลงกันไม่ได้ ให้แจ้งปัญหาในหน้างาน แอดมินจะพิจารณาแล้วตัดสินคืนเงินให้ลูกค้าหรือจ่ายเงินให้ช่าง",
      ),
    },
    {
      q: t("ใครสมัครเป็นช่างได้บ้าง?"),
      a: t(
        "ผู้มีทักษะงานช่างที่อายุ 18 ปีขึ้นไป กรอกประวัติและทักษะ แล้วส่งเอกสารยืนยันตัวตนให้ทีมงานตรวจสอบ",
      ),
    },
    {
      q: t("ช่างถอนเงินได้อย่างไร?"),
      a: t(
        "ตั้งบัญชีธนาคารในชื่อของช่างเองที่หน้ากระเป๋าเงิน แล้วส่งคำขอถอนขั้นต่ำ 100 บาท ทีมงานจะตรวจสอบและโอนเข้าบัญชีที่ตั้งไว้",
      ),
    },
  ];
  return (
    <section aria-labelledby="faq-title" className="mt-20">
      <SectionHead id="faq-title" title={t("คำถามที่พบบ่อย")} />
      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-3">
          {items.map(({ q, a }) => (
            <details
              key={q}
              className={`group transition-colors open:bg-violet-50/60 ${card}`}
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-2xl p-5 font-semibold focus-visible:outline-2 focus-visible:outline-primary [&::-webkit-details-marker]:hidden">
                {q}
                <ChevronDown
                  className="size-5 shrink-0 text-primary transition-transform group-open:rotate-180"
                  aria-hidden
                />
              </summary>
              <p className="px-5 pb-5 leading-relaxed text-muted-foreground">
                {a}
              </p>
            </details>
          ))}
        </div>
        <FaqArt className="hidden lg:block" />
      </div>
    </section>
  );
}

export function ClosingCta({ t }: { t: T }) {
  const floats = [
    { Icon: Wrench, cls: "left-[7%] top-[24%] floaty" },
    { Icon: BadgeCheck, cls: "right-[8%] top-[18%] floaty-slow" },
    { Icon: Wallet, cls: "left-[11%] bottom-[16%] floaty-slow" },
    { Icon: Zap, cls: "right-[10%] bottom-[20%] floaty" },
  ];
  return (
    <section
      aria-labelledby="cta-title"
      className="brand-gradient relative mt-20 overflow-hidden rounded-3xl p-8 text-center text-white shadow-xl sm:p-14"
    >
      <span
        className="absolute -left-12 -top-12 size-48 rounded-full bg-white/10"
        aria-hidden
      />
      <span
        className="absolute -bottom-20 -right-12 size-64 rounded-full bg-white/10"
        aria-hidden
      />
      <span
        className="absolute inset-0 opacity-40"
        style={{
          backgroundImage:
            "radial-gradient(rgb(255 255 255 / 0.55) 1.3px, transparent 1.7px)",
          backgroundSize: "20px 20px",
          maskImage: "radial-gradient(closest-side, transparent 55%, #000)",
        }}
        aria-hidden
      />
      {floats.map(({ Icon, cls }) => (
        <span
          key={cls}
          className={`absolute hidden size-12 place-items-center rounded-2xl bg-white/15 text-white ring-1 ring-white/40 backdrop-blur-sm md:grid ${cls}`}
          aria-hidden
        >
          <Icon className="size-6" />
        </span>
      ))}
      <div className="relative">
        <h2 id="cta-title" className="text-2xl font-bold sm:text-4xl">
          {t("พร้อมเริ่มแล้วหรือยัง?")}
        </h2>
        <p className="mx-auto mt-3 max-w-2xl text-balance leading-relaxed text-white/90">
          {t(
            "ปรึกษาอาการฟรี แอดมินแจ้งราคาให้คุณดูก่อนจ่ายทุกครั้ง",
          )}
        </p>
        <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            href={DISPATCH_MODE ? "/jobs/new" : "/register"}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-white px-6 font-semibold text-primary shadow-md transition-colors hover:bg-violet-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            {DISPATCH_MODE ? t("แจ้งซ่อม / ปรึกษาอาการ") : t("ลงทะเบียนฟรี")} <ArrowRight className="size-5" aria-hidden />
          </Link>
          <Link
            href="/login"
            className="inline-flex h-12 items-center justify-center rounded-xl border border-white/70 px-6 font-semibold text-white transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            {t("ฉันมีบัญชีแล้ว")}
          </Link>
        </div>
      </div>
    </section>
  );
}
