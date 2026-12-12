import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  BellRing,
  Check,
  ChevronDown,
  HandCoins,
  LockKeyhole,
  LogIn,
  MessageCircle,
  Scale,
  Send,
  TriangleAlert,
  UserPlus,
  Wallet,
  Wrench,
  Zap,
} from "lucide-react";
import { FaqArt, LineArt } from "./home/HeroArt";
import { TopicArt } from "./learn/LearnArt";
import { SKILL_ART } from "./category-art";
import { RoleSteps } from "./RoleSteps";
import { chipTone, toneName } from "./tones";
import { PLATFORM_FEE_RATE } from "@/lib/platform-shared";
import { SKILLS } from "@/lib/technician";
import { DISPATCH_MODE, OPEN_CATEGORIES, TRAVEL_BAHT_PER_KM, TRAVEL_FREE_KM } from "@/lib/dispatch";

// Sections of the public home page below the hero. Text is Thai keys passed through t() (see src/i18n/core.ts).
type T = (key: string, vars?: Record<string, string | number>) => string;

const FEE = Math.round(PLATFORM_FEE_RATE * 100);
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
      label: t("สำหรับผู้ว่าจ้าง"),
      steps: [
        {
          href: "/learn/c-post",
          art: <TopicArt slug="c-post" className="!rounded-none !ring-0" />,
          title: DISPATCH_MODE ? t("สมัครและแจ้งอาการ") : t("สมัครและลงงาน"),
          text: DISPATCH_MODE
            ? t("สมัครฟรีด้วยเบอร์มือถือและอีเมล แล้วเล่าอาการพร้อมรูปถ่าย เลือกได้ว่าจะแชทในเว็บหรือให้แอดมินโทรกลับ")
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
          title: t("ชำระเงินเข้าระบบพักเงินกลาง"),
          text: t("จ่ายตามราคาที่ตกลง เงินจะถูกพักไว้ ช่างยังไม่ได้รับเงินจนกว่างานจะเสร็จ"),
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
            "กรอกประวัติ ทักษะ และใบรับรอง แล้วส่งบัตรนักศึกษา บัตรประชาชน หรือใบอนุญาตวิชาชีพให้ทีมงานตรวจสอบ",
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
            "ลูกค้ายืนยันงานเสร็จ เงินเข้ากระเป๋าหลังหักค่าบริการ {n}% แล้วถอนเข้าบัญชีธนาคารของคุณได้",
            { n: FEE },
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

export function EscrowSection({ t, live = false }: { t: T; live?: boolean }) {
  const steps = [
    {
      icon: Wallet,
      title: t("ลูกค้าชำระเงิน"),
      text: t("จ่ายตามราคาที่ตกลงกับช่างเข้าระบบของ SermindTech"),
    },
    {
      icon: LockKeyhole,
      title: t("แพลตฟอร์มพักเงินไว้"),
      text: t("เงินถูกพักไว้อย่างปลอดภัย ช่างยังไม่ได้รับเงินจนกว่างานจะเสร็จ"),
    },
    {
      icon: BadgeCheck,
      title: t("ช่างทำงาน ลูกค้าตรวจงาน"),
      text: t("เมื่องานเรียบร้อย ลูกค้ากดยืนยันว่างานเสร็จแล้ว"),
    },
    {
      icon: HandCoins,
      title: t("โอนเงินให้ช่าง"),
      text: t("เงินเข้ากระเป๋าของช่างหลังหักค่าบริการแพลตฟอร์ม {n}%", { n: FEE }),
    },
  ];
  return (
    <section aria-labelledby="escrow-title" className="mt-20">
      <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-12">
        <div>
          <SectionHead
            id="escrow-title"
            title={t("ระบบพักเงินกลางทำงานอย่างไร")}
            sub={t(
              "เงินจะไม่ถึงมือช่างทันที ลูกค้าจึงมั่นใจว่างานเสร็จก่อนจ่ายจริง และช่างมั่นใจว่ามีเงินรอจ่ายแล้ว",
            )}
          />
          {/* Real money does not move yet (see terms section 5): say so next to the explanation. */}
          {!live && (
            <p
              role="note"
              className="mt-5 flex max-w-2xl items-start gap-2.5 rounded-xl bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-900 ring-1 ring-amber-300"
            >
              <TriangleAlert
                className="mt-0.5 size-4 shrink-0 text-amber-600"
                aria-hidden
              />
              <span>
                {t(
                  "ช่วงทดลองให้บริการ (beta): ตอนนี้ระบบชำระเงินเป็นระบบจำลอง ยังไม่มีการตัดเงินจริง",
                )}
              </span>
            </p>
          )}
        </div>
        <TopicArt
          slug="escrow"
          compact={false}
          className="max-w-lg lg:ml-auto"
        />
      </div>

      <ol className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map(({ icon: Icon, title, text }, i) => (
          <li key={title} className={`relative p-5 ${card}`}>
            <div className="flex items-center justify-between">
              <span className={`${chipTone(i)} size-11`}>
                <Icon className="size-5" aria-hidden />
              </span>
              <span className="text-sm font-bold text-violet-300" aria-hidden>
                0{i + 1}
              </span>
            </div>
            <h3 className="mt-4 font-semibold">{title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              {text}
            </p>
            {i < steps.length - 1 && (
              <ArrowRight
                className="absolute -right-5 top-1/2 hidden size-4 -translate-y-1/2 text-violet-400 lg:block"
                aria-hidden
              />
            )}
          </li>
        ))}
      </ol>

      <div className={`mt-6 p-6 ${card}`}>
        <h3 className="flex items-center gap-2 font-semibold">
          <Scale className="size-5 text-violet-600" aria-hidden />{" "}
          {t("ถ้ามีปัญหาระหว่างทาง")}
        </h3>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-muted-foreground marker:text-violet-500">
          <li>{t("ก่อนชำระเงิน ลูกค้ายกเลิกงานได้ ทั้งก่อนเลือกช่างและหลังเลือกช่างแล้ว")}</li>
          <li>
            {t(
              "หลังชำระเงิน ลูกค้าหรือช่างแจ้งปัญหาได้ในหน้างาน แอดมินจะพิจารณาจากรายละเอียด ข้อความในแชท และหลักฐาน แล้วตัดสินคืนเงินให้ลูกค้าหรือจ่ายเงินให้ช่าง",
            )}
          </li>
        </ul>
      </div>
    </section>
  );
}

export function LineGuide({
  t,
  live,
  oa,
}: {
  t: T;
  live: boolean;
  oa: string;
}) {
  const steps = [
    {
      icon: LogIn,
      title: t("เข้าสู่ระบบแล้วเปิดหน้าบัญชี"),
      text: t("เปิดเมนู “บัญชี” หาหัวข้อ “แจ้งเตือนทาง LINE” แล้วกดปุ่ม “เชื่อม LINE”"),
    },
    {
      icon: UserPlus,
      title: t("เปิดแชท LINE ของ SermindTech"),
      text: t("กด “เปิด LINE เพื่อส่งรหัส” หรือเพิ่มเพื่อน {oa} ในแอป LINE เอง", { oa }),
    },
    {
      icon: Send,
      title: t("ส่งรหัสเชื่อมต่อ"),
      text: t("ระบบพิมพ์ข้อความ LINK ตามด้วยรหัสให้แล้ว แค่กดส่ง รหัสใช้ได้ 10 นาที"),
    },
    {
      icon: BellRing,
      title: t("กลับมาตรวจสถานะ"),
      text: t("กลับมาที่เว็บ กด “ส่งแล้ว ตรวจสถานะ” เมื่อเห็น “เชื่อมแล้ว” ก็พร้อมรับแจ้งเตือน"),
    },
  ];
  return (
    <section aria-labelledby="line-title" className="mt-20">
      <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-12">
        <div>
          <SectionHead
            id="line-title"
            title={t("เชื่อม LINE รับแจ้งเตือนได้ทันที")}
            sub={t(
              DISPATCH_MODE
                ? "รับแจ้งราคาจากแอดมิน ข้อความ และการชำระเงินผ่าน LINE ไม่ต้องเปิดเว็บคอยดู ตั้งค่าครั้งเดียวใน 4 ขั้นตอน"
                : "รับแจ้งงานใหม่ ข้อเสนอราคา ข้อความ และการชำระเงินผ่าน LINE ไม่ต้องเปิดเว็บคอยดู ตั้งค่าครั้งเดียวใน 4 ขั้นตอน",
            )}
          />
          <ol className="mt-8 space-y-3">
            {steps.map(({ icon: Icon, title, text }, i) => (
              <li key={title} className={`flex gap-4 p-4 ${card}`}>
                <span className={`${chipTone(i)} size-11 shrink-0`}>
                  <Icon className="size-5" aria-hidden />
                </span>
                <div>
                  <h3 className="font-semibold">
                    <span
                      className="mr-2 text-sm font-bold text-violet-300"
                      aria-hidden
                    >
                      0{i + 1}
                    </span>
                    {title}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                    {text}
                  </p>
                </div>
              </li>
            ))}
          </ol>
          {live ? (
            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href={`https://line.me/R/ti/p/${encodeURIComponent(oa)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#06C755] px-6 font-semibold text-white transition-colors hover:bg-[#05b04b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#06C755]"
              >
                <MessageCircle className="size-5" aria-hidden />
                {t("เพิ่มเพื่อน LINE {oa}", { oa })}
              </a>
              <Link
                href="/account"
                className="btn-outline inline-flex h-12 items-center justify-center rounded-xl px-6 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                {t("ไปหน้าบัญชี")}
              </Link>
            </div>
          ) : (
            <p
              role="note"
              className="mt-6 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-300"
            >
              {t("ระบบแจ้งเตือนทาง LINE จะเปิดให้ใช้เร็วๆ นี้")}
            </p>
          )}
          <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
            <Check className="size-4 text-emerald-600" aria-hidden />
            {t("ยกเลิกการเชื่อมได้ทุกเมื่อที่หน้าบัญชี")}
          </p>
        </div>
        <LineArt className="max-w-md lg:ml-auto" />
      </div>
    </section>
  );
}

/** Dispatch mode: the home page leads with customers, so technician sign-up gets one compact block. */
export function TechJoin({ t }: { t: T }) {
  return (
    <section aria-labelledby="join-title" className="surface mt-20 grid items-center gap-6 rounded-3xl p-6 sm:p-8 md:grid-cols-[1fr_auto]">
      <div>
        <h2 id="join-title" className="text-2xl font-bold">
          {t("สมัครเป็นช่างกับเรา")}
        </h2>
        <p className="mt-2 max-w-2xl leading-relaxed text-muted-foreground">
          {t("นักเรียน นักศึกษาสายช่าง และบัณฑิตจบใหม่ อายุ 18 ปีขึ้นไป ยืนยันตัวตนแล้วรับงานจากแอดมิน รับเงินเข้ากระเป๋าหลังลูกค้ายืนยันงาน")}
        </p>
      </div>
      <Link
        href="/register"
        className="btn-outline inline-flex h-12 items-center justify-center rounded-xl px-6 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        {t("สมัครเป็นช่าง")}
      </Link>
    </section>
  );
}

export function FaqSection({ t, live = false }: { t: T; live?: boolean }) {
  const items = [
    {
      q: t("ค่าบริการของแพลตฟอร์มเท่าไหร่?"),
      a: t(
        "สมัครและลงงานฟรี แพลตฟอร์มหักค่าบริการ {n}% จากราคางานก่อนโอนให้ช่าง ลูกค้าจ่ายตามราคาที่ตกลงกับช่าง",
        { n: FEE },
      ),
    },
    live
      ? {
          q: t("ลูกค้าชำระเงินอย่างไร?"),
          a: DISPATCH_MODE
            ? t("หลังยืนยันราคา ระบบจะแสดง QR พร้อมเพย์ตามยอดรวม โอนเงินแล้วแนบสลิปในหน้างาน แอดมินตรวจสลิปแล้วพักเงินไว้ให้ ช่างเริ่มงานได้ทันทีที่ได้รับแจ้ง")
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
        "ช่างส่งบัตรนักศึกษา บัตรประชาชน หรือใบอนุญาตวิชาชีพ/บัตรวิศวกร ทีมงานตรวจสอบเอกสารตามที่ได้รับก่อนติดป้ายยืนยัน ป้ายนี้ไม่ใช่การรับประกันคุณภาพงาน จึงควรดูโปรไฟล์ ผลงาน และรีวิวประกอบด้วย",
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
        "นักเรียน นักศึกษาสายช่าง และวิศวกรจบใหม่ที่อายุ 18 ปีขึ้นไป กรอกประวัติและทักษะ แล้วส่งเอกสารยืนยันตัวตนให้ทีมงานตรวจสอบ",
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
            "สมัครฟรีด้วยเบอร์มือถือและอีเมล ไม่ว่าคุณจะมองหาช่างหรือต้องการหารายได้จากงานช่าง",
          )}
        </p>
        <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            href="/register"
            className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-white px-6 font-semibold text-primary shadow-md transition-colors hover:bg-violet-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            {t("สมัครสมาชิกฟรี")} <ArrowRight className="size-5" aria-hidden />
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
