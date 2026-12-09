import Link from "next/link";
import { redirect } from "next/navigation";
import { AppHeader, StatusBadge } from "@/components/AppHeader";
import { WithdrawForm } from "@/components/WithdrawForm";
import { PayoutAccountForm } from "@/components/PayoutAccountForm";
import { getCurrentUser, preload } from "@/lib/auth";
import { baht, timeAgo } from "@/lib/jobs";
import { getPayoutAccount, getWallet } from "@/lib/platform";
import { BANKS, PLATFORM_FEE_RATE, WITHDRAW_STATUS, maskAccount } from "@/lib/platform-shared";

// Session-dependent page: render per request.
export const instant = false;

export const metadata = { title: "กระเป๋าเงิน | SermindTech" };

const card = "rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6";

export default async function WalletPage() {
  const data = preload((id) => Promise.all([getWallet(id), getPayoutAccount(id)]));
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "technician") redirect("/dashboard");
  const [w, payout] = (await data)!;

  return (
    <div className="min-h-dvh">
      <AppHeader role={user.role} />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-8">
        <h1 className="text-2xl font-bold text-foreground sm:text-3xl">กระเป๋าเงิน</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          ระบบชำระเงินจำลอง (ยังไม่มีเงินจริงเคลื่อนไหว) · หักค่าบริการแพลตฟอร์ม {PLATFORM_FEE_RATE * 100}%
        </p>

        <dl className="mt-6 grid gap-4 sm:grid-cols-3">
          {[
            { label: "ถอนได้", value: w.available, strong: true },
            { label: "รอปิดงาน", value: w.held },
            { label: "รายได้สุทธิทั้งหมด", value: w.earnedTotal },
          ].map((s) => (
            <div key={s.label} className={`flex flex-col-reverse ${card} ${s.strong ? "ink-bg text-white" : ""}`}>
              <dd className={`mt-1 text-3xl font-bold tabular-nums ${s.strong ? "text-white" : "text-foreground"}`}>
                {baht(s.value)}
              </dd>
              <dt className={`text-sm ${s.strong ? "text-slate-300" : "text-muted-foreground"}`}>{s.label}</dt>
            </div>
          ))}
        </dl>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
          <section className={card} aria-labelledby="income-title">
            <h2 id="income-title" className="font-semibold text-foreground">
              รายการรับเงิน
            </h2>
            {w.entries.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">ยังไม่มีรายการ รายได้จะเข้าเมื่อลูกค้าชำระเงินและยืนยันงานเสร็จ</p>
            ) : (
              <ul className="mt-3 divide-y divide-border">
                {w.entries.map((e) => (
                  <li key={e.jobId} className="flex items-start justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <Link href={`/jobs/${e.jobId}`} className="font-medium text-foreground hover:text-primary hover:underline">
                        {e.title}
                      </Link>
                      <p className="text-sm text-muted-foreground">
                        {baht(e.amount)} − ค่าบริการ {baht(e.fee)} · {timeAgo(e.date)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold tabular-nums text-foreground">{baht(e.amount - e.fee)}</p>
                      <p className={`text-xs font-medium ${e.status === "released" ? "text-emerald-700" : "text-amber-700"}`}>
                        {e.status === "released" ? "เข้ากระเป๋าแล้ว" : e.status === "held" ? "รอปิดงาน" : "คืนเงินลูกค้า"}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <aside className="space-y-6">
            <section className={card}>
              <h2 className="mb-3 font-semibold text-foreground">บัญชีรับเงิน</h2>
              <PayoutAccountForm
                saved={
                  payout
                    ? { bankCode: payout.bankCode, accountMasked: maskAccount(payout.accountNumber), accountName: payout.accountName }
                    : null
                }
              />
            </section>
            <section className={card}>
              <h2 className="font-semibold text-foreground">ถอนเงิน</h2>
              <p className="mb-4 mt-1 text-sm text-muted-foreground">
                {payout
                  ? `โอนเข้า${BANKS[payout.bankCode]} ${maskAccount(payout.accountNumber)} หลังทีมงานอนุมัติ`
                  : "ตั้งค่าบัญชีรับเงินด้านบนก่อนถอน"}
              </p>
              <WithdrawForm available={payout ? w.available : 0} />
            </section>
            <section className={card}>
              <h2 className="font-semibold text-foreground">ประวัติการถอน</h2>
              {w.withdrawals.length === 0 ? (
                <p className="mt-2 text-sm text-muted-foreground">ยังไม่เคยถอนเงิน</p>
              ) : (
                <ul className="mt-3 space-y-3">
                  {w.withdrawals.map((x) => {
                    const st = WITHDRAW_STATUS[x.status];
                    return (
                      <li key={x.id} className="flex items-center justify-between gap-2">
                        <div>
                          <p className="font-semibold tabular-nums text-foreground">{baht(x.amount)}</p>
                          <p className="text-xs text-muted-foreground">
                            {timeAgo(x.createdAt)}
                            {x.bankCode && x.accountNumber && ` · ${BANKS[x.bankCode]} ${maskAccount(x.accountNumber)}`}
                          </p>
                        </div>
                        <StatusBadge label={st.label} tone={st.tone} />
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
