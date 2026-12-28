import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getI18n } from "@/i18n/server";
import { formatDate, formatDateTime } from "@/i18n/core";
import { AppHeader, StatusBadge } from "@/components/AppHeader";
import { LogoMark } from "@/components/Logo";
import { PrintButton } from "@/components/PrintButton";
import { getCurrentUser, isAdmin } from "@/lib/auth";
import { baht } from "@/lib/jobs";
import { RECEIPT_STATUS } from "@/lib/quote-math";
import { getReceiptDoc } from "@/lib/receipts";

// Session-dependent page: render per request.
export const instant = false;

export async function generateMetadata() {
  const { t } = await getI18n("app");
  return { title: `${t("ใบเสร็จรับเงิน")} | SermindTech` };
}

export default async function ReceiptPage({ params }: { params: Promise<{ id: string; no: string }> }) {
  const [{ t, locale }, { id, no }, user] = await Promise.all([getI18n("app"), params, getCurrentUser()]);
  if (!user) redirect("/login");
  const q = await getReceiptDoc(id, decodeURIComponent(no), { id: user.id, admin: isAdmin(user) });
  if (!q) notFound();
  const adminView = q.adminView;
  const st = RECEIPT_STATUS[q.status];
  const line = "flex justify-between gap-4 py-2";

  return (
    <div className="min-h-dvh print:bg-white">
      <div className="print:hidden">
        <AppHeader role={user.role} />
      </div>
      <main className="mx-auto max-w-2xl px-4 py-8 sm:px-8 print:max-w-none print:p-0">
        <div className="mb-6 flex items-center justify-between gap-3 print:hidden">
          <Link
            href={adminView ? "/admin?tab=jobs" : `/jobs/${q.jobId}`}
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-4" aria-hidden />
            {t(adminView ? "กลับไปรายการงาน" : "กลับไปหน้างาน")}
          </Link>
          <PrintButton />
        </div>

        <article className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8 print:rounded-none print:border-0 print:shadow-none">
          <header className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-5">
            <div className="flex items-center gap-3">
              <LogoMark size={44} />
              <div>
                <p className="text-lg font-bold text-foreground">SermindTech</p>
                <p className="text-xs text-muted-foreground">{t("ศูนย์รวมช่าง เซอมายเทค")} · sermindtech.com</p>
              </div>
            </div>
            <div className="text-right">
              <h1 className="text-xl font-bold text-foreground">{t("ใบเสร็จรับเงิน")}</h1>
              <p className="mt-1 font-mono text-sm text-foreground">{q.receiptNo}</p>
              <p className="text-xs text-muted-foreground">{formatDateTime(q.paidAt, locale, { dateStyle: "long", timeStyle: "short" })}</p>
            </div>
          </header>

          <dl className="grid gap-3 py-5 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-muted-foreground">{t("ลูกค้า")}</dt>
              <dd className="font-medium text-foreground">{q.customerName}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">{t("ช่าง")}</dt>
              <dd className="font-medium text-foreground">{q.technicianName}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-muted-foreground">{t("งาน")}</dt>
              <dd className="font-medium text-foreground">{q.jobTitle}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">{t("ช่องทางชำระ")}</dt>
              <dd className="font-medium text-foreground">
                {q.method === "slip" ? t("โอนเงิน (ตรวจสลิปแล้ว)") : t("ชำระแบบจำลอง (ทดสอบระบบ)")}
                {q.transRef && <span className="block font-mono text-xs text-muted-foreground">{t("เลขอ้างอิง")} {q.transRef}</span>}
              </dd>
            </div>
            {q.quoteNo && (
              <div>
                <dt className="text-muted-foreground">{t("อ้างอิงใบเสนอราคา")}</dt>
                <dd className="font-mono font-medium text-foreground">{q.quoteNo}</dd>
              </div>
            )}
            {q.transfer !== "full" && (
              <div>
                <dt className="text-muted-foreground">{t("งวดการชำระ")}</dt>
                <dd className="font-medium text-foreground">{q.transfer === "deposit" ? t("มัดจำ (ครั้งที่ 1 จาก 2)") : t("ส่วนที่เหลือ (ครั้งที่ 2 จาก 2)")}</dd>
              </div>
            )}
            <div>
              <dt className="text-muted-foreground">{t("สถานะ")}</dt>
              <dd className="mt-0.5">
                <StatusBadge label={t(st.label)} tone={st.tone} />
                {q.refundedAt && (
                  <span className="ml-2 text-xs text-muted-foreground">{formatDate(q.refundedAt, locale, { dateStyle: "long" })}</span>
                )}
              </dd>
            </div>
          </dl>

          <div className="border-t border-border pt-3 text-sm">
            <div className={line}>
              <span className="text-foreground">
                {q.servicePrice === null
                  ? t("ค่าบริการ")
                  : q.transfer === "deposit"
                  ? t("มัดจำค่าแรง 50% (จากค่าแรง {total})", { total: baht(q.laborTotal ?? 0, t) })
                  : q.transfer === "balance"
                    ? t("ค่าแรงส่วนที่เหลือ (จากค่าแรง {total})", { total: baht(q.laborTotal ?? 0, t) })
                    : t("ค่าบริการ")}
              </span>
              <span className="tabular-nums text-foreground">{baht(q.servicePrice ?? q.amount, t)}</span>
            </div>
            {q.travelKm !== null && (
              <div className={line}>
                <span className="text-foreground">{t("ค่าเดินทาง ({km} กม.)", { km: q.travelKm })}</span>
                <span className="tabular-nums text-foreground">{q.travelFee ? baht(q.travelFee, t) : t("ฟรี")}</span>
              </div>
            )}
            {q.parts.length > 0 && (
              <table className="my-2 w-full text-left">
                <caption className="py-1 text-left text-muted-foreground">{t("อะไหล่ · ศูนย์จัดซื้อและออกบิลในชื่อลูกค้า")}</caption>
                <thead className="text-xs text-muted-foreground">
                  <tr>
                    <th className="py-1 font-medium">{t("รายการ")}</th>
                    <th className="py-1 text-right font-medium">{t("จำนวน")}</th>
                    <th className="py-1 text-right font-medium">{t("ราคา/ชิ้น")}</th>
                    <th className="py-1 text-right font-medium">{t("รวม")}</th>
                  </tr>
                </thead>
                <tbody>
                  {q.parts.map((p, i) => (
                    <tr key={i} className="border-t border-border/60">
                      <td className="py-1.5 text-foreground">{p.name}</td>
                      <td className="py-1.5 text-right tabular-nums">{p.qty}</td>
                      <td className="py-1.5 text-right tabular-nums">{p.unitPrice.toLocaleString("en-US")}</td>
                      <td className="py-1.5 text-right tabular-nums">{(p.qty * p.unitPrice).toLocaleString("en-US")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <div className="mt-1 flex justify-between gap-4 border-t-2 border-foreground/80 pt-3 text-base font-bold">
              <span className="text-foreground">{t("ยอดที่ชำระ")}</span>
              <span className="tabular-nums text-primary">{baht(q.amount, t)}</span>
            </div>
          </div>

          <p className="mt-6 text-xs text-muted-foreground">
            {t("ช่างได้รับเงินเมื่อลูกค้ายืนยันว่างานเสร็จ")}
          </p>
        </article>
      </main>
    </div>
  );
}
