import Link from "next/link";
import { ArrowRight, BadgeCheck, Globe2, HeartHandshake, MessageCircle, ShieldCheck } from "lucide-react";
import { SLOGAN } from "@/components/Logo";
import { PublicFooter, PublicHeader } from "@/components/PublicChrome";
import { chipTone } from "@/components/tones";
import { getI18n } from "@/i18n/server";

// The language comes from a cookie: render per request.
export const instant = false;

export async function generateMetadata() {
  const { t } = await getI18n();
  return {
    title: `${t("เกี่ยวกับเรา")} | SermindTech`,
    description: t("SermindTech แพลตฟอร์มศูนย์รวมช่าง บริการด้วยใจ ครบจบที่เดียว"),
  };
}

const values = [
  { icon: ShieldCheck, title: "ปลอดภัยและโปร่งใส", text: "ระบบพักเงินกลางดูแลเงินของคุณ ช่างได้รับเงินเมื่อคุณยืนยันว่างานเสร็จแล้วเท่านั้น" },
  { icon: BadgeCheck, title: "คุณภาพที่ตรวจสอบได้", text: "ช่างทุกคนยืนยันตัวตน มีโปรไฟล์ ผลงาน และรีวิวจากลูกค้าจริงให้ดูก่อนตัดสินใจ" },
  { icon: HeartHandshake, title: "บริการด้วยใจ", text: "เราใส่ใจทุกงาน ตั้งแต่ซ่อมเล็กในบ้านจนถึงงานโครงการ เพื่อให้ทั้งลูกค้าและช่างได้รับประสบการณ์ที่ดี" },
  { icon: Globe2, title: "เปิดกว้างสำหรับทุกคน", text: "ใช้งานได้ทั้งภาษาไทย อังกฤษ ลาว และพม่า เพื่อให้ทุกคนเข้าถึงงานและบริการได้ง่ายขึ้น" },
];

const steps = [
  { title: "บอกงานที่ต้องการ", text: "เรียกช่างด่วน หรือประกาศงานพร้อมรายละเอียดและรูปภาพ" },
  { title: "เลือกช่างที่ใช่", text: "เปรียบเทียบราคา โปรไฟล์ และรีวิว แล้วชำระเงินเข้าระบบพักเงินกลาง" },
  { title: "งานเสร็จ จ่ายเงินให้ช่าง", text: "ตรวจงานแล้วกดยืนยัน ระบบโอนเงินให้ช่างทันที พร้อมให้คะแนนรีวิว" },
];

export default async function AboutPage() {
  const { locale, t } = await getI18n();
  return (
    <div className="aurora-bg flex min-h-dvh flex-col text-foreground">
      <PublicHeader t={t} locale={locale} />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-8 sm:py-14">
        <p className="inline-flex w-fit items-center rounded-full bg-white px-3.5 py-1.5 text-sm font-semibold tracking-wide text-cyan-800 ring-1 ring-cyan-200">{t("เกี่ยวกับเรา")}</p>
        <h1 className="mt-3 max-w-3xl text-4xl font-bold leading-tight sm:text-5xl">
          <span className="brand-text">{t(SLOGAN)}</span>
        </h1>
        <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted-foreground">
          {t(
            "SermindTech (เซอมายเทค) คือแพลตฟอร์มศูนย์รวมช่างที่เชื่อมผู้ว่าจ้างกับช่างรุ่นใหม่คุณภาพ ทั้งนักเรียน นักศึกษาสายช่าง และวิศวกรจบใหม่ ให้การเรียกช่างเป็นเรื่องง่าย รวดเร็ว และไว้ใจได้",
          )}
        </p>

        <section className="mt-12 grid gap-6 surface rounded-2xl p-6 sm:p-8 lg:grid-cols-2" aria-labelledby="mission">
          <div>
            <h2 id="mission" className="text-xl font-bold">
              {t("พันธกิจของเรา")}
            </h2>
            <p className="mt-3 leading-relaxed text-muted-foreground">
              {t("ทำให้ทุกบ้านและทุกธุรกิจเข้าถึงช่างที่ไว้ใจได้ในราคาที่เป็นธรรม ด้วยระบบที่โปร่งใสตั้งแต่เริ่มจนจบงาน")}
            </p>
          </div>
          <div>
            <h2 className="text-xl font-bold">{t("โอกาสสำหรับช่างรุ่นใหม่")}</h2>
            <p className="mt-3 leading-relaxed text-muted-foreground">
              {t("เปิดโอกาสให้ช่างรุ่นใหม่มีรายได้ระหว่างเรียนและหลังจบ สะสมผลงานเป็นพอร์ตโฟลิโอ และเติบโตในสายอาชีพได้อย่างมั่นคง")}
            </p>
          </div>
        </section>

        <section className="mt-14" aria-labelledby="values">
          <h2 id="values" className="text-2xl font-bold">
            {t("สิ่งที่เราให้ความสำคัญ")}
          </h2>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {values.map(({ icon: Icon, title, text }, i) => (
              <li key={title} className="surface rounded-2xl p-5">
                <span className={`${chipTone(i)} size-11`}>
                  <Icon className="size-5" aria-hidden />
                </span>
                <h3 className="mt-4 font-semibold">{t(title)}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{t(text)}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-14" aria-labelledby="how">
          <h2 id="how" className="text-2xl font-bold">
            {t("ใช้งานง่ายใน 3 ขั้นตอน")}
          </h2>
          <ol className="mt-6 grid gap-4 md:grid-cols-3">
            {steps.map(({ title, text }, i) => (
              <li key={title} className="flex gap-4 surface rounded-2xl p-5">
                <span className="brand-gradient grid size-10 shrink-0 place-items-center rounded-xl text-lg font-bold text-white shadow-sm">{i + 1}</span>
                <span>
                  <span className="block font-semibold">{t(title)}</span>
                  <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">{t(text)}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>

        <section className="mt-14 flex flex-col gap-5 surface rounded-2xl p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div>
            <h2 className="text-xl font-bold">{t("ติดต่อเรา")}</h2>
            <p className="mt-2 text-muted-foreground">{t("สอบถามหรือแจ้งปัญหาได้ทาง LINE Official Account")}</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <a
              href="https://line.me/R/ti/p/%40464ynekq"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#06C755] px-5 font-semibold text-white transition-colors hover:bg-[#05b04b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#06C755]"
            >
              <MessageCircle className="size-5" aria-hidden /> LINE @464ynekq
            </a>
            <Link
              href="/register"
              className="btn-brand inline-flex h-12 items-center justify-center gap-2 rounded-xl px-5 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              {t("สมัครสมาชิกฟรี")} <ArrowRight className="size-5" aria-hidden />
            </Link>
          </div>
        </section>
      </main>
      <PublicFooter t={t} />
    </div>
  );
}
