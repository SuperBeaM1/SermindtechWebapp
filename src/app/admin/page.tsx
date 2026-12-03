import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { ActionButton } from "@/components/ActionButton";
import { AdminVerifyActions } from "@/components/AdminVerifyActions";
import { AdminDisputeActions } from "@/components/AdminDisputeActions";
import { listMessages } from "@/lib/jobs-db";
import { AppHeader, StatusBadge } from "@/components/AppHeader";
import { EmptyState } from "@/components/JobCard";
import { getCurrentUser, isAdmin } from "@/lib/auth";
import { JOB_STATUS, baht, timeAgo } from "@/lib/jobs";
import { adminListDisputes, adminListJobs, adminListUsers, adminListWithdrawals, adminPendingVerifications } from "@/lib/platform";
import { BANKS, DOC_TYPES } from "@/lib/platform-shared";

// Session-dependent page: render per request.
export const instant = false;

export const metadata = { title: "แอดมิน | SermindTech" };

const TABS = [
  { key: "verify", label: "ยืนยันตัวตน" },
  { key: "withdraw", label: "ถอนเงิน" },
  { key: "disputes", label: "ข้อพิพาท" },
  { key: "users", label: "ผู้ใช้" },
  { key: "jobs", label: "งาน" },
] as const;
type Tab = (typeof TABS)[number]["key"];

const card = "rounded-2xl border border-border bg-card p-5 shadow-sm";
const fmtPhone = (p: string) => `${p.slice(0, 3)}-${p.slice(3, 6)}-${p.slice(6)}`;

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ tab?: string; q?: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!isAdmin(user)) notFound();
  const sp = await searchParams;
  const tab: Tab = TABS.some((t) => t.key === sp.tab) ? (sp.tab as Tab) : "verify";
  const q = (sp.q ?? "").slice(0, 50);

  return (
    <div className="min-h-dvh">
      <AppHeader role={user.role} />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-8">
        <h1 className="text-2xl font-bold text-foreground sm:text-3xl">แอดมิน</h1>
        <nav aria-label="หมวดแอดมิน" className="mt-5 flex flex-wrap gap-2">
          {TABS.map((t) => (
            <Link
              key={t.key}
              href={`/admin?tab=${t.key}`}
              aria-current={tab === t.key ? "page" : undefined}
              className={`inline-flex min-h-11 items-center rounded-lg px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-primary ${
                tab === t.key ? "bg-primary text-on-primary" : "text-muted-foreground hover:bg-muted"
              }`}
            >
              {t.label}
            </Link>
          ))}
        </nav>
        <div className="mt-6">
          {tab === "verify" && <Verifications />}
          {tab === "withdraw" && <Withdrawals />}
          {tab === "disputes" && <Disputes />}
          {tab === "users" && <Users q={q} meId={user.id} />}
          {tab === "jobs" && <Jobs />}
        </div>
      </main>
    </div>
  );
}

async function Verifications() {
  const list = await adminPendingVerifications();
  if (!list.length) return <EmptyState title="ไม่มีคำขอรอตรวจ" text="คำขอยืนยันตัวตนใหม่จะขึ้นที่นี่" />;
  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {list.map((v) => (
        <li key={v.id} className={card}>
          <p className="font-semibold text-foreground">{v.name}</p>
          <p className="text-sm text-muted-foreground">
            {fmtPhone(v.phone)} · {DOC_TYPES[v.docType]} · {timeAgo(v.createdAt)}
          </p>
          {v.fileUrl ? (
            <a
              href={v.fileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
            >
              เปิดไฟล์ {v.fileName} <ExternalLink className="size-3.5" aria-hidden />
            </a>
          ) : (
            <p className="mt-2 text-sm text-destructive">ไม่พบไฟล์</p>
          )}
          <AdminVerifyActions id={v.id} />
        </li>
      ))}
    </ul>
  );
}

async function Disputes() {
  const list = await adminListDisputes();
  if (!list.length) return <EmptyState title="ไม่มีข้อพิพาท" text="เมื่อลูกค้าหรือช่างแจ้งปัญหางานที่ชำระเงินแล้ว จะขึ้นที่นี่" />;
  const chats = await Promise.all(list.map((d) => listMessages(d.jobId)));
  return (
    <ul className="space-y-4">
      {list.map((d, i) => (
        <li key={d.jobId} className={card}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-semibold text-foreground">{d.title}</h2>
              <p className="text-sm text-muted-foreground">
                {d.openedByCustomer ? "ลูกค้า" : "ช่าง"}แจ้ง · {timeAgo(d.createdAt)}
              </p>
            </div>
            <p className="text-right">
              <span className="block text-xl font-bold tabular-nums text-foreground">{baht(d.amount)}</span>
              <span className="text-xs text-muted-foreground">ช่างจะได้ {baht(d.amount - d.fee)}</span>
            </p>
          </div>
          <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">&ldquo;{d.reason}&rdquo;</p>
          <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-muted-foreground">ลูกค้า</dt>
              <dd className="text-foreground">
                {d.customer ? `${d.customer.name} · ${fmtPhone(d.customer.phone)}` : "-"}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">ช่าง</dt>
              <dd className="text-foreground">
                {d.technician ? `${d.technician.name} · ${fmtPhone(d.technician.phone)}` : "-"}
              </dd>
            </div>
          </dl>
          <details className="mt-3">
            <summary className="cursor-pointer text-sm font-semibold text-primary">แชทของงานนี้ ({chats[i].length} ข้อความ)</summary>
            <ol className="mt-2 max-h-64 space-y-1 overflow-y-auto rounded-lg bg-muted/40 p-3 text-sm">
              {chats[i].length === 0 && <li className="text-muted-foreground">ไม่มีข้อความ</li>}
              {chats[i].map((m) => (
                <li key={m.id}>
                  <span className="font-semibold">{m.senderId === d.customerId ? "ลูกค้า" : "ช่าง"}:</span> {m.body}
                </li>
              ))}
            </ol>
          </details>
          <AdminDisputeActions jobId={d.jobId} refundLabel="คืนเงินลูกค้า" releaseLabel="จ่ายเงินช่าง" />
        </li>
      ))}
    </ul>
  );
}

async function Withdrawals() {
  const list = await adminListWithdrawals();
  if (!list.length) return <EmptyState title="ไม่มีคำขอถอนเงิน" text="คำขอถอนเงินของช่างจะขึ้นที่นี่" />;
  return (
    <ul className="space-y-3">
      {list.map((w) => (
        <li key={w.id} className={`${card} flex flex-wrap items-center justify-between gap-3`}>
          <div>
            <p className="text-xl font-bold tabular-nums text-foreground">{baht(w.amount)}</p>
            <p className="text-sm text-muted-foreground">
              {w.bank ? (
                <>
                  {BANKS[w.bank.code] ?? w.bank.code} ·{" "}
                  <span className="font-semibold tabular-nums text-foreground">{w.bank.number}</span> · ชื่อบัญชี {w.bank.name}
                </>
              ) : (
                <>พร้อมเพย์ {fmtPhone(w.phone)}</>
              )}
              <br />
              {w.name} · {timeAgo(w.createdAt)}
            </p>
          </div>
          <div className="flex gap-2">
            <ActionButton
              url={`/api/admin/withdrawals/${w.id}`}
              body={{ status: "paid" }}
              label="โอนแล้ว"
              variant="success"
              size="sm"
              confirmText={`ยืนยันว่าโอน ${w.amount.toLocaleString("th-TH")} บาทให้ ${w.name} แล้ว?`}
            />
            <ActionButton
              url={`/api/admin/withdrawals/${w.id}`}
              body={{ status: "rejected" }}
              label="ปฏิเสธ"
              variant="danger"
              size="sm"
              confirmText="ปฏิเสธคำขอถอนนี้? ยอดจะกลับเข้ากระเป๋าช่าง"
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

async function Users({ q, meId }: { q: string; meId: string }) {
  const list = await adminListUsers(q);
  return (
    <>
      <form className="mb-4 flex gap-2" role="search">
        <input type="hidden" name="tab" value="users" />
        <label htmlFor="q" className="sr-only">
          ค้นหาผู้ใช้
        </label>
        <input
          id="q"
          name="q"
          defaultValue={q}
          placeholder="ค้นหาเบอร์หรือชื่อ"
          className="h-11 flex-1 rounded-xl border border-border bg-card px-4 focus:border-primary focus:outline-none focus:ring-4 focus:ring-violet-100"
        />
        <button className="h-11 cursor-pointer rounded-xl bg-primary px-5 text-sm font-semibold text-on-primary hover:bg-primary-hover">
          ค้นหา
        </button>
      </form>
      {list.length === 0 ? (
        <EmptyState title="ไม่พบผู้ใช้" text="ลองค้นหาด้วยคำอื่น" />
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
          {list.map((u) => (
            <li key={u.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
              <div>
                <p className="font-medium text-foreground">
                  {u.name}{" "}
                  <span className="text-sm font-normal text-muted-foreground">
                    · {u.role === "technician" ? "ช่าง" : "ผู้ว่าจ้าง"}
                  </span>
                </p>
                <p className="text-sm text-muted-foreground">
                  {u.phone ? fmtPhone(u.phone) : "ลบข้อมูลแล้ว"} · สมัคร {timeAgo(u.createdAt)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {u.closedAt && <StatusBadge label="ปิดบัญชีแล้ว" tone="bg-slate-200 text-slate-700" />}
                {u.bannedAt && <StatusBadge label="ถูกระงับ" tone="bg-red-100 text-red-800" />}
                {u.id !== meId &&
                  (u.bannedAt ? (
                    <ActionButton url={`/api/admin/users/${u.id}`} body={{ banned: false }} label="ยกเลิกระงับ" variant="outline" size="sm" />
                  ) : (
                    <ActionButton
                      url={`/api/admin/users/${u.id}`}
                      body={{ banned: true }}
                      label="ระงับบัญชี"
                      variant="danger"
                      size="sm"
                      confirmText={`ระงับบัญชี ${u.name}? ผู้ใช้จะเข้าสู่ระบบไม่ได้`}
                    />
                  ))}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

async function Jobs() {
  const list = await adminListJobs();
  if (!list.length) return <EmptyState title="ยังไม่มีงาน" text="งานที่ลูกค้าสร้างจะขึ้นที่นี่" />;
  return (
    <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      {list.map((j) => {
        const st = JOB_STATUS[j.status];
        return (
          <li key={j.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
            <div className="min-w-0">
              <p className="truncate font-medium text-foreground">{j.title}</p>
              <p className="text-sm text-muted-foreground">
                {j.category} · {j.customer} · {timeAgo(j.createdAt)}
                {j.payment && ` · ชำระ ${baht(j.payment.amount)} (${j.payment.status === "held" ? "พักไว้" : j.payment.status === "released" ? "จ่ายช่างแล้ว" : "คืนเงิน"})`}
              </p>
            </div>
            <StatusBadge label={st.label} tone={st.tone} />
          </li>
        );
      })}
    </ul>
  );
}
