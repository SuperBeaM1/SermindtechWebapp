import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { AppHeader } from "@/components/AppHeader";
import { PrintButton } from "@/components/PrintButton";
import { getCurrentUser, preload } from "@/lib/auth";
import { listReleasedPayments } from "@/lib/platform";
import { monthKey, monthlyIncome } from "@/lib/income";
import { getI18n } from "@/i18n/server";

// Session-dependent page: render per request.
export const instant = false;

export async function generateMetadata() {
  const { t } = await getI18n("app");
  return { title: `${t("รายงานรายได้รายเดือน")} | SermindTech` };
}

const FIRST_YEAR = 2026;

export default async function IncomeReportPage({ searchParams }: { searchParams: Promise<{ year?: string }> }) {
  const { t, locale } = await getI18n("app");
  await connection(); // "this year" and the print date are per request
  const thisYear = Number(monthKey(new Date().toISOString()).slice(0, 4));
  const asked = Number((await searchParams).year);
  const year = Number.isInteger(asked) && asked >= FIRST_YEAR && asked <= thisYear ? asked : thisYear;
  const data = preload((id) => listReleasedPayments(id, year));
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "technician") redirect("/dashboard");
  const months = monthlyIncome((await data)!);
  const total = months.reduce(
    (s, m) => ({ jobs: s.jobs + m.jobs, service: s.service + m.service, parts: s.parts + m.parts, fee: s.fee + m.fee, net: s.net + m.net }),
    { jobs: 0, service: 0, parts: 0, fee: 0, net: 0 },
  );
  const tag = locale === "th" ? "th-TH" : locale === "en" ? "en-GB" : locale;
  const money = (n: number) => n.toLocaleString("th-TH");
  const monthName = (key: string) =>
    new Date(`${key}-15T00:00:00Z`).toLocaleDateString(tag, { month: "long", year: "numeric", timeZone: "Asia/Bangkok" });
  const printed = new Date().toLocaleDateString(tag, { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Bangkok" });
  const cell = "px-3 py-2 text-right tabular-nums";
  const yearLink = "inline-flex min-h-10 items-center gap-1 rounded-lg border border-border px-3 text-sm hover:bg-muted";

  return (
    <div className="min-h-dvh print:bg-white">
      <div className="print:hidden">
        <AppHeader role={user.role} />
      </div>
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-8 print:max-w-none print:p-0">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <Link href="/wallet" className="text-sm text-muted-foreground underline underline-offset-4">
            {t("กลับไปกระเป๋าเงิน")}
          </Link>
          <PrintButton />
        </div>

        <h1 className="text-2xl font-bold text-foreground sm:text-3xl">{t("รายงานรายได้รายเดือน")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {user.firstName} {user.lastName} · {t("ปี {y}", { y: locale === "th" ? year + 543 : year })} · {t("พิมพ์เมื่อ {d}", { d: printed })}
        </p>

        <nav aria-label={t("เลือกปี")} className="mt-4 flex gap-2 print:hidden">
          {year > FIRST_YEAR && (
            <Link href={`/wallet/income?year=${year - 1}`} className={yearLink}>
              <ChevronLeft className="size-4" aria-hidden /> {locale === "th" ? year + 542 : year - 1}
            </Link>
          )}
          {year < thisYear && (
            <Link href={`/wallet/income?year=${year + 1}`} className={yearLink}>
              {locale === "th" ? year + 544 : year + 1} <ChevronRight className="size-4" aria-hidden />
            </Link>
          )}
        </nav>

        {months.length === 0 ? (
          <p className="mt-6 rounded-2xl border border-border bg-card p-6 text-muted-foreground">{t("ยังไม่มีรายได้ที่โอนให้คุณในปีนี้")}</p>
        ) : (
          <div className="mt-6 overflow-x-auto rounded-2xl border border-border bg-card print:border-0">
            <table className="w-full min-w-[40rem] text-sm">
              <thead className="bg-muted/60 text-muted-foreground">
                <tr>
                  <th scope="col" className="px-3 py-2 text-left font-medium">{t("เดือน")}</th>
                  <th scope="col" className={`${cell} font-medium`}>{t("งาน")}</th>
                  <th scope="col" className={`${cell} font-medium`}>{t("ค่าแรงและค่าเดินทาง")}</th>
                  <th scope="col" className={`${cell} font-medium`}>{t("ค่าอะไหล่")}</th>
                  <th scope="col" className={`${cell} font-medium`}>{t("ส่วนแบ่งศูนย์")}</th>
                  <th scope="col" className={`${cell} font-medium`}>{t("รับสุทธิ")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {months.map((m) => (
                  <tr key={m.month}>
                    <th scope="row" className="px-3 py-2 text-left font-medium text-foreground">{monthName(m.month)}</th>
                    <td className={cell}>{m.jobs}</td>
                    <td className={cell}>{money(m.service)}</td>
                    <td className={cell}>{money(m.parts)}</td>
                    <td className={cell}>{m.fee ? `-${money(m.fee)}` : "0"}</td>
                    <td className={`${cell} font-semibold text-foreground`}>{money(m.net)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t-2 border-border font-semibold text-foreground">
                <tr>
                  <th scope="row" className="px-3 py-2 text-left">{t("รวมทั้งปี")}</th>
                  <td className={cell}>{total.jobs}</td>
                  <td className={cell}>{money(total.service)}</td>
                  <td className={cell}>{money(total.parts)}</td>
                  <td className={cell}>{total.fee ? `-${money(total.fee)}` : "0"}</td>
                  <td className={cell}>{money(total.net)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}

        <ul className="mt-4 list-disc space-y-1 pl-5 text-xs text-muted-foreground">
          <li>{t("หน่วยเป็นบาท นับตามวันที่เงินโอนเข้ากระเป๋าของคุณ (เวลาไทย)")}</li>
          <li>{t("ค่าอะไหล่คือเงินที่ลูกค้าจ่ายคืนค่าของที่คุณซื้อมา ไม่ถูกหักส่วนแบ่ง")}</li>
          <li>{t("ใช้ประกอบการยื่นภาษีเงินได้ ไม่ใช่หนังสือรับรองการหักภาษี ณ ที่จ่าย (50 ทวิ)")}</li>
        </ul>
      </main>
    </div>
  );
}
