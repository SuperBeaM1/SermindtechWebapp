import Link from "next/link";
import {
  AirVent,
  ArrowRight,
  BadgeCheck,
  Car,
  ChevronDown,
  CircuitBoard,
  Droplets,
  Flame,
  Hammer,
  HandCoins,
  Laptop,
  LockKeyhole,
  PaintRoller,
  Scale,
  TriangleAlert,
  Wallet,
  WashingMachine,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { RoleSteps } from "./RoleSteps";
import { PLATFORM_FEE_RATE } from "@/lib/platform-shared";
import { SKILLS } from "@/lib/technician";

// Sections of the public home page below the hero. Text is Thai keys passed through t() (see src/i18n/core.ts).
type T = (key: string, vars?: Record<string, string | number>) => string;

const FEE = Math.round(PLATFORM_FEE_RATE * 100);
const card = "rounded-2xl bg-white/[0.06] ring-1 ring-white/10";

const SKILL_ICONS: Record<(typeof SKILLS)[number], LucideIcon> = {
  "ไฟฟ้า": Zap,
  "ประปา": Droplets,
  "แอร์ / เครื่องทำความเย็น": AirVent,
  "ช่างไม้ / เฟอร์นิเจอร์": Hammer,
  "ทาสี / ปูกระเบื้อง": PaintRoller,
  "อิเล็กทรอนิกส์": CircuitBoard,
  "คอมพิวเตอร์ / IT": Laptop,
  "เครื่องใช้ไฟฟ้า": WashingMachine,
  "ยานยนต์": Car,
  "เชื่อม / โลหะ": Flame,
};

function SectionHead({ id, title, sub }: { id: string; title: string; sub?: string }) {
  return (
    <header className="max-w-2xl">
      <h2 id={id} className="text-2xl font-bold sm:text-3xl">
        {title}
      </h2>
      {sub && <p className="mt-2 leading-relaxed text-slate-300">{sub}</p>}
    </header>
  );
}

export function HowItWorks({ t }: { t: T }) {
  const tabs = [
    {
      id: "customer",
      label: t("สำหรับผู้ว่าจ้าง"),
      steps: [
        { title: t("สมัครและลงงาน"), text: t("สมัครฟรีด้วยเบอร์มือถือและอีเมล แล้วลงงานแบบเรียกด่วนหรือประกาศงาน พร้อมรายละเอียดและรูปภาพ") },
        { title: t("เลือกช่างที่ใช่"), text: t("ช่างส่งราคามาให้ ดูโปรไฟล์ ผลงาน และรีวิว แล้วเลือกคนที่ถูกใจ") },
        { title: t("ชำระเงินเข้าระบบพักเงินกลาง"), text: t("จ่ายตามราคาที่ตกลง เงินจะถูกพักไว้ ช่างยังไม่ได้รับเงินจนกว่างานจะเสร็จ") },
        { title: t("ตรวจงานและกดยืนยัน"), text: t("เมื่องานเรียบร้อย กดยืนยันเพื่อโอนเงินให้ช่าง แล้วให้คะแนนรีวิว") },
      ],
    },
    {
      id: "technician",
      label: t("สำหรับช่าง"),
      steps: [
        { title: t("สมัครและยืนยันตัวตน"), text: t("กรอกประวัติ ทักษะ และใบรับรอง แล้วส่งบัตรนักศึกษา บัตรประชาชน หรือใบอนุญาตวิชาชีพให้ทีมงานตรวจสอบ") },
        { title: t("ดูงานและเสนอราคา"), text: t("ดูงานใกล้คุณที่ตรงกับทักษะ แล้วเสนอราคาพร้อมข้อความแนะนำตัว") },
        { title: t("ทำงานเมื่อได้รับเลือก"), text: t("เมื่อลูกค้าเลือกคุณและชำระเงินเข้าระบบ เริ่มงานได้อย่างสบายใจ และคุยรายละเอียดกับลูกค้าผ่านแชทในหน้างาน") },
        { title: t("รับเงินเข้ากระเป๋า"), text: t("ลูกค้ายืนยันงานเสร็จ เงินเข้ากระเป๋าหลังหักค่าบริการ {n}% แล้วถอนเข้าบัญชีธนาคารของคุณได้", { n: FEE }) },
      ],
    },
  ];
  return (
    <section id="how-it-works" aria-labelledby="how-title" className="mt-20 scroll-mt-8">
      <SectionHead id="how-title" title={t("เริ่มใช้งานอย่างไร")} sub={t("เลือกบทบาทของคุณ เพื่อดูขั้นตอนตั้งแต่สมัครจนจบงาน")} />
      <RoleSteps tabs={tabs} label={t("เลือกบทบาท")} />
    </section>
  );
}

export function JobCategories({ t }: { t: T }) {
  return (
    <section aria-labelledby="cat-title" className="mt-20">
      <SectionHead
        id="cat-title"
        title={t("รองรับงานช่างหลากหลายประเภท")}
        sub={t("ลงงานได้ใน {n} หมวดหลัก ตั้งแต่ซ่อมเล็กในบ้านจนถึงงานโครงการ", { n: SKILLS.length })}
      />
      <ul className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {SKILLS.map((k) => {
          const Icon = SKILL_ICONS[k];
          return (
            <li key={k} className={`flex items-center gap-3 p-4 ${card}`}>
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/10 text-cyan-300">
                <Icon className="size-5" aria-hidden />
              </span>
              <span className="text-sm font-semibold leading-snug">{t(k)}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function EscrowSection({ t, live = false }: { t: T; live?: boolean }) {
  const steps = [
    { icon: Wallet, title: t("ลูกค้าชำระเงิน"), text: t("จ่ายตามราคาที่ตกลงกับช่างเข้าระบบของ SermindTech") },
    { icon: LockKeyhole, title: t("แพลตฟอร์มพักเงินไว้"), text: t("เงินถูกพักไว้อย่างปลอดภัย ช่างยังไม่ได้รับเงินจนกว่างานจะเสร็จ") },
    { icon: BadgeCheck, title: t("ช่างทำงาน ลูกค้าตรวจงาน"), text: t("เมื่องานเรียบร้อย ลูกค้ากดยืนยันว่างานเสร็จแล้ว") },
    { icon: HandCoins, title: t("โอนเงินให้ช่าง"), text: t("เงินเข้ากระเป๋าของช่างหลังหักค่าบริการแพลตฟอร์ม {n}%", { n: FEE }) },
  ];
  return (
    <section aria-labelledby="escrow-title" className="mt-20">
      <SectionHead
        id="escrow-title"
        title={t("ระบบพักเงินกลางทำงานอย่างไร")}
        sub={t("เงินจะไม่ถึงมือช่างทันที ลูกค้าจึงมั่นใจว่างานเสร็จก่อนจ่ายจริง และช่างมั่นใจว่ามีเงินรอจ่ายแล้ว")}
      />
      {/* Real money does not move yet (see terms section 5): say so next to the explanation. */}
      {!live && (
        <p
          role="note"
          className="mt-5 flex max-w-2xl items-start gap-2.5 rounded-xl bg-amber-400/10 px-4 py-3 text-sm leading-relaxed text-amber-100 ring-1 ring-amber-300/30"
        >
          <TriangleAlert className="mt-0.5 size-4 shrink-0 text-amber-300" aria-hidden />
          <span>{t("ช่วงทดลองให้บริการ (beta): ตอนนี้ระบบชำระเงินเป็นระบบจำลอง ยังไม่มีการตัดเงินจริง")}</span>
        </p>
      )}

      <ol className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map(({ icon: Icon, title, text }, i) => (
          <li key={title} className={`relative p-5 ${card}`}>
            <div className="flex items-center justify-between">
              <span className="grid size-11 place-items-center rounded-xl bg-white/10 text-cyan-300">
                <Icon className="size-5" aria-hidden />
              </span>
              <span className="text-sm font-bold text-slate-500" aria-hidden>
                0{i + 1}
              </span>
            </div>
            <h3 className="mt-4 font-semibold">{title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-400">{text}</p>
            {i < steps.length - 1 && (
              <ArrowRight className="absolute -right-5 top-1/2 hidden size-4 -translate-y-1/2 text-cyan-300 lg:block" aria-hidden />
            )}
          </li>
        ))}
      </ol>

      <div className={`mt-6 p-6 ${card}`}>
        <h3 className="flex items-center gap-2 font-semibold">
          <Scale className="size-5 text-cyan-300" aria-hidden /> {t("ถ้ามีปัญหาระหว่างทาง")}
        </h3>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-300 marker:text-cyan-300">
          <li>{t("ก่อนชำระเงิน ลูกค้ายกเลิกงานได้ ทั้งก่อนเลือกช่างและหลังเลือกช่างแล้ว")}</li>
          <li>
            {t("หลังชำระเงิน ลูกค้าหรือช่างแจ้งปัญหาได้ในหน้างาน แอดมินจะพิจารณาจากรายละเอียด ข้อความในแชท และหลักฐาน แล้วตัดสินคืนเงินให้ลูกค้าหรือจ่ายเงินให้ช่าง")}
          </li>
        </ul>
      </div>
    </section>
  );
}

export function FaqSection({ t, live = false }: { t: T; live?: boolean }) {
  const items = [
    { q: t("ค่าบริการของแพลตฟอร์มเท่าไหร่?"), a: t("สมัครและลงงานฟรี แพลตฟอร์มหักค่าบริการ {n}% จากราคางานก่อนโอนให้ช่าง ลูกค้าจ่ายตามราคาที่ตกลงกับช่าง", { n: FEE }) },
    live
      ? { q: t("ลูกค้าชำระเงินอย่างไร?"), a: t("หลังเลือกช่าง ระบบจะแสดง QR พร้อมเพย์ตามยอดงาน โอนเงินแล้วแนบสลิปในหน้างาน ระบบตรวจสลิปและพักเงินไว้ให้ ช่างเริ่มงานได้ทันทีที่ได้รับแจ้ง") }
      : { q: t("ตอนนี้ชำระเงินจริงได้แล้วหรือยัง?"), a: t("ยังไม่ได้ ตอนนี้เป็นช่วงทดลองให้บริการ (beta) ระบบชำระเงินเป็นระบบจำลอง ยังไม่มีการตัดเงินจริง และเราจะแจ้งล่วงหน้าก่อนเปิดใช้ระบบชำระเงินจริง") },
    { q: t("ช่างยืนยันตัวตนอย่างไร?"), a: t("ช่างส่งบัตรนักศึกษา บัตรประชาชน หรือใบอนุญาตวิชาชีพ/บัตรวิศวกร ทีมงานตรวจสอบเอกสารตามที่ได้รับก่อนติดป้ายยืนยัน ป้ายนี้ไม่ใช่การรับประกันคุณภาพงาน จึงควรดูโปรไฟล์ ผลงาน และรีวิวประกอบด้วย") },
    { q: t("ถ้างานไม่เรียบร้อยต้องทำอย่างไร?"), a: t("คุยกับช่างผ่านแชทในหน้างานก่อน หากตกลงกันไม่ได้ ให้แจ้งปัญหาในหน้างาน แอดมินจะพิจารณาแล้วตัดสินคืนเงินให้ลูกค้าหรือจ่ายเงินให้ช่าง") },
    { q: t("ใครสมัครเป็นช่างได้บ้าง?"), a: t("นักเรียน นักศึกษาสายช่าง และวิศวกรจบใหม่ที่อายุ 18 ปีขึ้นไป กรอกประวัติและทักษะ แล้วส่งเอกสารยืนยันตัวตนให้ทีมงานตรวจสอบ") },
    { q: t("ช่างถอนเงินได้อย่างไร?"), a: t("ตั้งบัญชีธนาคารในชื่อของช่างเองที่หน้ากระเป๋าเงิน แล้วส่งคำขอถอนขั้นต่ำ 100 บาท ทีมงานจะตรวจสอบและโอนเข้าบัญชีที่ตั้งไว้") },
  ];
  return (
    <section aria-labelledby="faq-title" className="mt-20">
      <SectionHead id="faq-title" title={t("คำถามที่พบบ่อย")} />
      <div className="mt-8 max-w-3xl space-y-3">
        {items.map(({ q, a }) => (
          <details key={q} className={`group transition-colors open:bg-white/[0.09] ${card}`}>
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-2xl p-5 font-semibold focus-visible:outline-2 focus-visible:outline-cyan-300 [&::-webkit-details-marker]:hidden">
              {q}
              <ChevronDown className="size-5 shrink-0 text-cyan-300 transition-transform group-open:rotate-180" aria-hidden />
            </summary>
            <p className="px-5 pb-5 leading-relaxed text-slate-300">{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function ClosingCta({ t }: { t: T }) {
  return (
    <section aria-labelledby="cta-title" className={`mt-20 p-8 text-center sm:p-12 ${card}`}>
      <h2 id="cta-title" className="text-2xl font-bold sm:text-3xl">
        {t("พร้อมเริ่มแล้วหรือยัง?")}
      </h2>
      <p className="mx-auto mt-3 max-w-xl leading-relaxed text-slate-300">
        {t("สมัครฟรีด้วยเบอร์มือถือและอีเมล ไม่ว่าคุณจะมองหาช่างหรือต้องการหารายได้จากงานช่าง")}
      </p>
      <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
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
    </section>
  );
}
