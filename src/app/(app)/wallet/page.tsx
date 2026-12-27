import { paymentMode } from "@/lib/payment-config";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AppHeader, StatusBadge } from "@/components/AppHeader";
import { WithdrawForm } from "@/components/WithdrawForm";
import { PayoutAccountForm } from "@/components/PayoutAccountForm";
import { getCurrentUser, preload } from "@/lib/auth";
import { baht, timeAgo } from "@/lib/jobs";
import { getPayoutAccount, getWallet } from "@/lib/platform";
import { BANKS, WITHDRAW_STATUS, maskAccount } from "@/lib/platform-shared";
import { currentCenterRate } from "@/lib/settings";
import { getI18n } from "@/i18n/server";

// Session-dependent page: render per request.
export const instant = false;

export async function generateMetadata() {
  const { t } = await getI18n("app");
  return { title: `${t("กระเป๋าเงิน")} | SermindTech` };
}

const card = "rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6";

export default async function WalletPage() {
  const { t } = await getI18n("app");
  const data = preload((id) => Promise.all([getWallet(id), getPayoutAccount(id)]));
  const rate = currentCenterRate();
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "technician") redirect("/dashboard");
  const [w, payout] = (await data)!;

  const ratePct = Math.round((await rate) * 100);
  return (
    <div className="min-h-dvh">
      <AppHeader role={user.role} />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold text-foreground sm:text-3xl">{t("กระเป๋าเงิน")}</h1>
          <Link href="/wallet/income" className="inline-flex min-h-10 items-center rounded-lg border border-border px-3 text-sm font-medium hover:bg-muted">
            {t("รายงานรายได้รายเดือน")}
          </Link>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          {paymentMode() === "live"
            ? t("ตอนนี้ศูนย์หักส่วนแบ่ง {n}% จากค่าแรงเท่านั้น · ทีมงานโอนเงินเข้าบัญชีที่คุณตั้งไว้", { n: ratePct })
            : t("ระบบชำระเงินจำลอง (ยังไม่มีเงินจริงเคลื่อนไหว) · ตอนนี้ศูนย์หักส่วนแบ่ง {n}% จากค่าแรงเท่านั้น", { n: ratePct })}
        </p>

        <dl className="mt-6 grid gap-4 sm:grid-cols-3">
          {[
            { label: "ถอนได้", value: w.available, strong: true },
            { label: "รอปิดงาน", value: w.held },
            { label: "รายได้สุทธิทั้งหมด", value: w.earnedTotal },
          ].map((s) => (
            <div key={s.label} className={`flex flex-col-reverse ${card} ${s.strong ? "brand-gradient border-transparent text-white" : ""}`}>
              <dd className={`mt-1 text-3xl font-bold tabular-nums ${s.strong ? "text-white" : "text-foreground"}`}>
                {baht(s.value, t)}
              </dd>
              <dt className={`text-sm ${s.strong ? "text-white/90" : "text-muted-foreground"}`}>{t(s.label)}</dt>
            </div>
          ))}
        </dl>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
          <section className={card} aria-labelledby="income-title">
            <h2 id="income-title" className="font-semibold text-foreground">
              {t("รายการรับเงิน")}
            </h2>
            {w.entries.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">{t("ยังไม่มีรายการ รายได้จะเข้าเมื่อลูกค้าชำระเงินและยืนยันงานเสร็จ")}</p>
            ) : (
              <ul className="mt-3 divide-y divide-border">
                {w.entries.map((e) => (
                  <li key={e.id} className="flex items-start justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <Link href={`/jobs/${e.jobId}`} className="font-medium text-foreground hover:text-primary hover:underline">
                        {e.title}
                      </Link>
                      <p className="text-sm text-muted-foreground">
                        {baht(e.amount, t)} − {t("ค่าบริการ")} {baht(e.fee, t)} · {timeAgo(e.date, t)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold tabular-nums text-foreground">{baht(e.amount - e.fee, t)}</p>
                      <p className={`text-xs font-medium ${e.status === "released" ? "text-emerald-700" : "text-amber-700"}`}>
                        {e.status === "released" ? t("เข้ากระเป๋าแล้ว") : e.status === "held" ? t("รอปิดงาน") : t("คืนเงินลูกค้า")}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <aside className="space-y-6">
            <section className={card}>
              <h2 className="mb-3 font-semibold text-foreground">{t("บัญชีรับเงิน")}</h2>
              <PayoutAccountForm
                saved={
                  payout
                    ? { bankCode: payout.bankCode, accountMasked: maskAccount(payout.accountNumber), accountName: payout.accountName }
                    : null
                }
              />
            </section>
            <section className={card}>
              <h2 className="font-semibold text-foreground">{t("ถอนเงิน")}</h2>
              <p className="mb-4 mt-1 text-sm text-muted-foreground">
                {payout
                  ? t("โอนเข้า {bank} {account} หลังทีมงานอนุมัติ", { bank: t(BANKS[payout.bankCode]), account: maskAccount(payout.accountNumber) })
                  : t("ตั้งค่าบัญชีรับเงินด้านบนก่อนถอน")}
              </p>
              <WithdrawForm available={payout ? w.available : 0} />
            </section>
            <section className={card}>
              <h2 className="font-semibold text-foreground">{t("ประวัติการถอน")}</h2>
              {w.withdrawals.length === 0 ? (
                <p className="mt-2 text-sm text-muted-foreground">{t("ยังไม่เคยถอนเงิน")}</p>
              ) : (
                <ul className="mt-3 space-y-3">
                  {w.withdrawals.map((x) => {
                    const st = WITHDRAW_STATUS[x.status];
                    return (
                      <li key={x.id} className="flex items-center justify-between gap-2">
                        <div>
                          <p className="font-semibold tabular-nums text-foreground">{baht(x.amount, t)}</p>
                          <p className="text-xs text-muted-foreground">
                            {timeAgo(x.createdAt, t)}
                            {x.bankCode && x.accountNumber && ` · ${t(BANKS[x.bankCode])} ${maskAccount(x.accountNumber)}`}
                          </p>
                        </div>
                        <StatusBadge label={t(st.label)} tone={st.tone} />
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </aside>
        </div>
      </main>
    </div>
  );
}
