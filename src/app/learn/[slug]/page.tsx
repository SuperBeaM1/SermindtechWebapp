import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, TriangleAlert } from "lucide-react";
import { LearnArt } from "@/components/learn/LearnArt";
import { TOPICS, topicBySlug, topicsIn } from "@/components/learn/topics";
import { ClosingCta } from "@/components/HomeSections";
import { PublicFooter, PublicHeader } from "@/components/PublicChrome";
import { chipTone, toneName } from "@/components/tones";
import { paymentMode } from "@/lib/payment-config";
import { PLATFORM_FEE_RATE } from "@/lib/platform-shared";
import { getI18n } from "@/i18n/server";

// The language comes from a cookie: render per request.
export const instant = false;

const FEE = Math.round(PLATFORM_FEE_RATE * 100);
const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const topic = topicBySlug((await params).slug);
  if (!topic) return {};
  const { t } = await getI18n("learn");
  return { title: `${t(topic.title)} | SermindTech`, description: t(topic.lead, { n: FEE }) };
}

export default async function LearnPage({ params }: { params: Promise<{ slug: string }> }) {
  const topic = topicBySlug((await params).slug);
  if (!topic) notFound();
  const { locale, t } = await getI18n("learn");

  const idx = TOPICS.indexOf(topic);
  const tone = toneName(idx);
  const siblings = topicsIn(topic.group);
  const at = siblings.indexOf(topic);
  const prev = siblings[at - 1];
  const next = siblings[at + 1];
  const Icon = topic.icon;
  const label =
    topic.group === "feature"
      ? t("ฟีเจอร์เด่น")
      : `${t(topic.group === "customer" ? "สำหรับผู้ว่าจ้าง" : "สำหรับช่าง")} · ${t("ขั้นตอนที่ {n} จาก 4", { n: topic.n })}`;

  return (
    <div className="aurora-bg flex min-h-dvh flex-col text-foreground">
      <PublicHeader t={t} locale={locale} />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-6 pt-4 sm:px-8">
        <Link href="/" className={`inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-primary hover:underline ${focus}`}>
          <ArrowLeft className="size-4" aria-hidden /> {t("หน้าแรก")}
        </Link>

        <section className="mt-2 grid items-center gap-8 lg:grid-cols-2 lg:gap-12">
          <div>
            <p className={`${chipTone(idx)} inline-flex w-fit items-center gap-2 !rounded-full px-3.5 py-1.5 text-sm font-semibold`}>
              <Icon className="size-4" aria-hidden /> {label}
            </p>
            <h1 className="mt-4 text-3xl font-bold leading-tight sm:text-5xl">{t(topic.title)}</h1>
            <p className="mt-4 max-w-xl text-lg leading-relaxed text-muted-foreground">{t(topic.lead, { n: FEE })}</p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Link href="/register" className={`btn-brand inline-flex h-12 items-center justify-center gap-2 rounded-xl px-6 font-semibold ${focus}`}>
                {t("สมัครสมาชิกฟรี")} <ArrowRight className="size-5" aria-hidden />
              </Link>
              <Link href="/login" className={`btn-outline inline-flex h-12 items-center justify-center rounded-xl px-6 font-semibold ${focus}`}>
                {t("ฉันมีบัญชีแล้ว")}
              </Link>
            </div>
          </div>
          <LearnArt kind={topic.art} tone={`cat-${tone}`} />
        </section>

        <section aria-labelledby="know-title" className="mt-14">
          <h2 id="know-title" className="text-2xl font-bold">{t("สิ่งที่คุณควรรู้")}</h2>
          <ol className="mt-5 grid gap-4 md:grid-cols-3">
            {topic.points.map((p, i) => (
              <li key={p} className="surface rounded-2xl p-5">
                <span className="brand-gradient grid size-9 place-items-center rounded-xl text-base font-bold text-white shadow-sm">
                  <Check className="size-5" aria-hidden />
                  <span className="sr-only">{i + 1}</span>
                </span>
                <p className="mt-4 leading-relaxed">{t(p, { n: FEE })}</p>
              </li>
            ))}
          </ol>
          {topic.payment && paymentMode() !== "live" && (
            <p
              role="note"
              className="mt-5 flex max-w-2xl items-start gap-2.5 rounded-xl bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-900 ring-1 ring-amber-300"
            >
              <TriangleAlert className="mt-0.5 size-4 shrink-0 text-amber-600" aria-hidden />
              <span>{t("ช่วงทดลองให้บริการ (beta): ตอนนี้ระบบชำระเงินเป็นระบบจำลอง ยังไม่มีการตัดเงินจริง")}</span>
            </p>
          )}
        </section>

        <nav aria-label={t("หัวข้อในกลุ่มนี้")} className="mt-14">
          <h2 className="text-lg font-bold">{t("หัวข้อในกลุ่มนี้")}</h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {[
              prev && { topic: prev, dir: t("หัวข้อก่อนหน้า"), back: true },
              next && { topic: next, dir: t("หัวข้อถัดไป"), back: false },
            ]
              .filter((x) => !!x)
              .map((x) => (
                <li key={x.topic.slug} className={x.back ? "" : "sm:col-start-2"}>
                  <Link
                    href={`/learn/${x.topic.slug}`}
                    className={`surface group flex min-h-16 items-center gap-3 rounded-2xl p-4 transition-transform hover:-translate-y-0.5 ${focus} ${x.back ? "" : "flex-row-reverse text-right"}`}
                  >
                    {x.back ? (
                      <ArrowLeft className="size-5 shrink-0 text-primary" aria-hidden />
                    ) : (
                      <ArrowRight className="size-5 shrink-0 text-primary" aria-hidden />
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs font-semibold text-muted-foreground">{x.dir}</span>
                      <span className="mt-0.5 block font-semibold group-hover:text-primary">{t(x.topic.title)}</span>
                    </span>
                  </Link>
                </li>
              ))}
          </ul>
        </nav>

        <ClosingCta t={t} />
      </main>
      <PublicFooter t={t} />
    </div>
  );
}
