import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { ActionButton } from "@/components/ActionButton";
import { AdminVerifyActions } from "@/components/AdminVerifyActions";
import { AdminDisputeActions } from "@/components/AdminDisputeActions";
import { listMessagesForJobs } from "@/lib/jobs-db";
import { AdminRequestActions } from "@/components/AdminRequestActions";
import { ChatPanel } from "@/components/ChatPanel";
import { AutoRefresh, ResponseBadge } from "@/components/ResponseBadge";
import { listOpenConsults } from "@/lib/consult-db";
import { adminCandidatesFor, adminListRequests } from "@/lib/dispatch-db";
import { DISPATCH_MODE, OPEN_CATEGORIES } from "@/lib/dispatch";
import { listCatalog } from "@/lib/catalog-db";
import { AdminCatalog } from "@/components/AdminCatalog";
import { AdminPromoForm } from "@/components/AdminPromoForm";
import { currentCenterRate, getPromoUntil } from "@/lib/settings";
import { AppHeader, StatusBadge } from "@/components/AppHeader";
import { EmptyState } from "@/components/JobCard";
import { getCurrentUser, isAdmin } from "@/lib/auth";
import { TabbedSection } from "@/components/TabbedSection";
import { JOB_STATUS, baht, timeAgo } from "@/lib/jobs";
import { adminPendingSlips } from "@/lib/payments";
import { payConfigProblems, paymentMode } from "@/lib/payment-config";
import { AdminSlipActions } from "@/components/AdminSlipActions";
import { AdminPartsActions } from "@/components/AdminPartsActions";
import { CENTER_NOTE_MAX, adminHeldParts } from "@/lib/center-parts";
import { AdminAddTechnician, SetupCodeButton } from "@/components/AdminAddTechnician";
import { adminListDisputes, adminListJobs, adminListUsers, adminListWithdrawals, adminPendingVerifications } from "@/lib/platform";
import { BANKS, DOC_TYPES } from "@/lib/platform-shared";
import { getI18n } from "@/i18n/server";

// Session-dependent page: render per request.
export const instant = false;

export async function generateMetadata() {
  const { t } = await getI18n("app");
  return { title: `${t("แอดมิน")} | SermindTech` };
}

const TABS = [
  ...(DISPATCH_MODE
    ? [{ key: "requests", label: "คำขอซ่อม" } as const, { key: "consults", label: "ขอปรึกษา (ยังไม่สมัคร)" } as const, { key: "catalog", label: "ราคากลาง" } as const]
    : []),
  { key: "verify", label: "ผู้สมัครช่าง" },
  { key: "addtech", label: "เพิ่มช่าง" },
  { key: "slips", label: "สลิปชำระเงิน" },
  { key: "parts", label: "ค่าอะไหล่รอซื้อ" },
  { key: "withdraw", label: "ถอนเงิน" },
  { key: "disputes", label: "ข้อพิพาท" },
  { key: "users", label: "ผู้ใช้" },
  { key: "jobs", label: "งาน" },
] as const;
type Tab = (typeof TABS)[number]["key"];

const card = "rounded-2xl border border-border bg-card p-5 shadow-sm";
const fmtPhone = (p: string) => `${p.slice(0, 3)}-${p.slice(3, 6)}-${p.slice(6)}`;

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ tab?: string; q?: string }> }) {
  const { t } = await getI18n("app");
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!isAdmin(user)) notFound();
  const sp = await searchParams;
  const tab: Tab = TABS.some((tb) => tb.key === sp.tab) ? (sp.tab as Tab) : DISPATCH_MODE ? "requests" : "verify";
  const q = (sp.q ?? "").slice(0, 50);

  return (
    <div className="min-h-dvh">
      <AppHeader role={user.role} />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-8">
        <h1 className="text-2xl font-bold text-foreground sm:text-3xl">{t("แอดมิน")}</h1>
        <TabbedSection
          label={t("หมวดแอดมิน")}
          current={tab}
          tabs={TABS.map((tb) => ({ key: tb.key, label: t(tb.label), href: `/admin?tab=${tb.key}` }))}
        >
        <div className="mt-6">
          {(tab === "requests" || tab === "consults") && <AutoRefresh />}
          {tab === "requests" && <Requests meId={user.id} />}
          {tab === "consults" && <Consults />}
          {tab === "catalog" && <Catalog />}
          {tab === "verify" && <Verifications />}
          {tab === "addtech" && <AdminAddTechnician />}
          {tab === "slips" && <Slips />}
          {tab === "parts" && <HeldPartsList />}
          {tab === "withdraw" && <Withdrawals />}
          {tab === "disputes" && <Disputes />}
          {tab === "users" && <Users q={q} meId={user.id} />}
          {tab === "jobs" && <Jobs />}
          </div>
        </TabbedSection>
      </main>
    </div>
  );
}

/** Time of the first admin chat reply (internal notes do not count). */
function firstReply(msgs: { senderId: string; createdAt: string; isNote?: boolean }[] | undefined, customerId: string) {
  return msgs?.find((m) => m.senderId !== customerId && !m.isNote)?.createdAt;
}

async function Consults() {
  const { t } = await getI18n("app");
  const list = await listOpenConsults();
  if (!list.length) return <EmptyState title={t("ไม่มีลูกค้ารอปรึกษา")} text={t("ลูกค้าที่ฝากเบอร์ไว้โดยยังไม่สมัครจะขึ้นที่นี่")} />;
  return (
    <ul className="space-y-4">
      {list.map((c) => (
        <li key={c.id} className={card}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-semibold text-foreground">{c.name}</h2>
              <p className="text-sm text-muted-foreground">
                {t(c.category)} · {timeAgo(c.createdAt, t)}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <ResponseBadge createdAt={c.createdAt} respondedAt={c.respondedAt} />
              <StatusBadge label={c.status === "new" ? t("ยังไม่ได้โทร") : t("โทรแล้ว")} tone={c.status === "new" ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-800"} />
            </div>
          </div>
          <p className="mt-3 whitespace-pre-wrap rounded-lg bg-muted px-3 py-2 text-sm text-foreground">{c.description}</p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <a href={`tel:${c.phone}`} className="btn-brand inline-flex min-h-11 items-center rounded-xl px-4 text-sm font-semibold text-white">
              {t("โทร")} {fmtPhone(c.phone)}
            </a>
            {c.status === "new" && <ActionButton url={`/api/admin/consults/${c.id}`} method="PATCH" body={{ status: "contacted" }} label={t("โทรแล้ว")} variant="success" size="sm" />}
            <ActionButton url={`/api/admin/consults/${c.id}`} method="PATCH" body={{ status: "closed" }} label={t("ปิดรายการ")} variant="outline" size="sm" confirmText={t("ปิดรายการนี้? ลูกค้าคนนี้จะหายจากรายการ")} />
          </div>
        </li>
      ))}
    </ul>
  );
}

async function Requests({ meId }: { meId: string }) {
  const { t } = await getI18n("app");
  const list = await adminListRequests();
  if (!list.length) return <EmptyState title={t("ไม่มีคำขอซ่อมรอดำเนินการ")} text={t("คำขอใหม่จากลูกค้าจะขึ้นที่นี่")} />;
  const [chats, candidates, services] = await Promise.all([
    listMessagesForJobs(list.map((r) => r.id), "admin"),
    adminCandidatesFor(list),
    listCatalog({ activeOnly: true }),
  ]);
  return (
    <ul className="space-y-6">
      {list.map((r, i) => (
        <li key={r.id} className={card}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-semibold text-foreground">{r.title}</h2>
              <p className="text-sm text-muted-foreground">
                {t(r.category)} · {r.area} · {timeAgo(r.createdAt, t)}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {firstReply(chats[i], r.customer.id) !== undefined || r.status === "open" ? (
                <ResponseBadge createdAt={r.createdAt} respondedAt={firstReply(chats[i], r.customer.id) ?? null} />
              ) : null}
              <StatusBadge label={r.status === "quoted" ? t("รอลูกค้ายืนยันราคา") : t(JOB_STATUS[r.status].label)} tone={JOB_STATUS[r.status].tone} />
            </div>
          </div>
          <p className="mt-3 whitespace-pre-wrap rounded-lg bg-muted px-3 py-2 text-sm text-foreground">{r.description}</p>
          {r.photos.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {r.photos.map((u, k) => (
                <a key={u} href={u} target="_blank" rel="noopener noreferrer">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={u} alt={t("รูปที่ {n}", { n: k + 1 })} className="size-20 rounded-lg object-cover ring-1 ring-border" />
                </a>
              ))}
            </div>
          )}
          <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-muted-foreground">{t("ลูกค้า")}</dt>
              <dd className="text-foreground">{r.customer.name}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">{t("ช่องทางที่สะดวก")}</dt>
              <dd className="font-semibold text-foreground">
                {r.contactPref === "call" ? (
                  <a href={`tel:${r.customer.phone}`} className="text-primary hover:underline">
                    {t("ให้แอดมินโทรกลับ")} · {fmtPhone(r.customer.phone)}
                    {r.callTime && ` · ${r.callTime}`}
                  </a>
                ) : (
                  t("แชทในเว็บ")
                )}
              </dd>
            </div>
            {r.travel && r.lat !== null && r.lng !== null && (
              <div>
                <dt className="text-muted-foreground">{t("หมุดลูกค้า")}</dt>
                <dd>
                  <a
                    href={`https://www.google.com/maps?q=${r.lat},${r.lng}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-primary hover:underline"
                  >
                    {t("เปิดแผนที่")} <ExternalLink className="size-3.5" aria-hidden />
                  </a>
                </dd>
              </div>
            )}
          </dl>
          {r.rejectReason && r.status === "open" && (
            <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
              {t("ต้องส่งราคาใหม่:")} &ldquo;{r.rejectReason}&rdquo;
            </p>
          )}
          {r.techDecline && !r.pendingQuote && (
            <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-900">
              {t("{name} ปฏิเสธงาน ต้องเลือกช่างใหม่:", { name: r.techDecline.name })} &ldquo;{r.techDecline.reason}&rdquo;
            </p>
          )}
          {r.pendingQuote && (
            <p className="mt-3 rounded-lg bg-violet-50 px-3 py-2 text-sm text-violet-900">
              {r.pendingQuote.techAccepted ? t("รอลูกค้ายืนยัน:") : t("รอช่างกดรับงาน:")} {r.pendingQuote.technicianName} · {baht(r.pendingQuote.total, t)}
              {r.pendingQuoteNo && (
                <>
                  {" · "}
                  <Link href={`/jobs/${r.id}/quotes/${r.pendingQuoteNo}`} className="font-medium underline underline-offset-2">
                    {t("ดูใบเสนอราคา")} {r.pendingQuoteNo}
                  </Link>
                </>
              )}
            </p>
          )}
          <div className="mt-4">
            <ChatPanel
              jobId={r.id}
              meId={meId}
              otherName={r.customer.name}
              initial={chats[i]}
              canSend
              thread="admin"
              customerId={r.customer.id}
              viewerIsAdmin
              allowNote={r.contactPref === "call"}
            />
          </div>
          <AdminRequestActions
            jobId={r.id}
            travel={r.travel}
            candidates={candidates[i]}
            catalog={r.catalog}
            services={services.filter((c) => c.category === r.category)}
          />
        </li>
      ))}
    </ul>
  );
}

async function Catalog() {
  const [items, promoUntil, rate] = await Promise.all([listCatalog(), getPromoUntil(), currentCenterRate()]);
  return (
    <div className="space-y-6">
      <AdminPromoForm promoUntil={promoUntil} ratePct={Math.round(rate * 100)} />
      <AdminCatalog items={items} categories={OPEN_CATEGORIES} />
    </div>
  );
}

async function Verifications() {
  const { t } = await getI18n("app");
  const list = await adminPendingVerifications();
  if (!list.length) return <EmptyState title={t("ไม่มีผู้สมัครรอพิจารณา")} text={t("ใบสมัครช่างใหม่จะขึ้นที่นี่")} />;
  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {list.map((v) => (
        <li key={v.id} className={card}>
          <div className="flex items-start gap-3">
            {v.photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={v.photoUrl} alt="" className="size-14 shrink-0 rounded-full object-cover ring-1 ring-border" />
            ) : (
              <span className="grid size-14 shrink-0 place-items-center rounded-full bg-muted text-xs text-muted-foreground">{t("ไม่มีรูป")}</span>
            )}
            <div className="min-w-0">
              <p className="font-semibold text-foreground">{v.name}</p>
              <p className="text-sm text-muted-foreground">
                {fmtPhone(v.phone)} · {timeAgo(v.createdAt, t)}
              </p>
            </div>
          </div>
          {v.profile && (
            <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
              <dt className="text-muted-foreground">{t("อายุ")}</dt>
              <dd>{v.profile.age ?? "-"}</dd>
              <dt className="text-muted-foreground">{t("การศึกษา")}</dt>
              <dd>
                {v.profile.educationLevel && t(v.profile.educationLevel)} {v.profile.major} · {v.profile.institution} ({t(v.profile.educationStatus)})
              </dd>
              <dt className="text-muted-foreground">{t("ทักษะ")}</dt>
              <dd>{v.profile.skills.map((s) => t(s)).join(", ")}</dd>
              <dt className="text-muted-foreground">{t("ประสบการณ์")}</dt>
              <dd>{t("{n} ปี", { n: v.profile.experienceYears })}</dd>
              <dt className="text-muted-foreground">{t("พื้นที่ให้บริการ")}</dt>
              <dd>
                {v.profile.serviceArea}
                {v.pin && (
                  <>
                    {" · "}
                    <a
                      href={`https://www.google.com/maps?q=${v.pin.lat},${v.pin.lng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-primary hover:underline"
                    >
                      {t("ดูหมุด")}
                    </a>
                  </>
                )}
              </dd>
              {v.profile.bio && (
                <>
                  <dt className="text-muted-foreground">{t("แนะนำตัว")}</dt>
                  <dd className="whitespace-pre-line">{v.profile.bio}</dd>
                </>
              )}
              <dt className="text-muted-foreground">{t("ใบรับรอง")}</dt>
              <dd>
                {v.certificates.length
                  ? v.certificates.map((c, i) => (
                      <span key={i}>
                        {i > 0 && ", "}
                        {c.url ? (
                          <a href={c.url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                            {c.name}
                          </a>
                        ) : (
                          c.name
                        )}
                      </span>
                    ))
                  : t("ไม่มี")}
              </dd>
            </dl>
          )}
          <p className="mt-3 text-sm font-medium text-foreground">{t(DOC_TYPES[v.docType])}</p>
          {v.fileUrl ? (
            <a
              href={v.fileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
            >
              {t("เปิดไฟล์")}{" "}{v.fileName} <ExternalLink className="size-3.5" aria-hidden />
            </a>
          ) : (
            <p className="mt-1 text-sm text-destructive">{t("ไม่พบไฟล์")}</p>
          )}
          <AdminVerifyActions id={v.id} />
        </li>
      ))}
    </ul>
  );
}

async function Disputes() {
  const { t } = await getI18n("app");
  const list = await adminListDisputes();
  if (!list.length) return <EmptyState title={t("ไม่มีข้อพิพาท")} text={t("เมื่อลูกค้าหรือช่างแจ้งปัญหางานที่ชำระเงินแล้ว จะขึ้นที่นี่")} />;
  const chats = await listMessagesForJobs(list.map((d) => d.jobId));
  return (
    <ul className="space-y-4">
      {list.map((d, i) => (
        <li key={d.jobId} className={card}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-semibold text-foreground">{d.title}</h2>
              <p className="text-sm text-muted-foreground">
                {d.openedByCustomer ? t("ลูกค้า") : t("ช่าง")}{t("แจ้ง ·")}{" "}{timeAgo(d.createdAt, t)}
              </p>
            </div>
            <p className="text-right">
              <span className="block text-xl font-bold tabular-nums text-foreground">{baht(d.amount, t)}</span>
              <span className="text-xs text-muted-foreground">{t("ช่างจะได้")}{" "}{baht(d.amount - d.fee, t)}</span>
            </p>
          </div>
          <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">&ldquo;{d.reason}&rdquo;</p>
          <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-muted-foreground">{t("ลูกค้า")}</dt>
              <dd className="text-foreground">
                {d.customer ? `${d.customer.name} · ${fmtPhone(d.customer.phone)}` : "-"}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">{t("ช่าง")}</dt>
              <dd className="text-foreground">
                {d.technician ? `${d.technician.name} · ${fmtPhone(d.technician.phone)}` : "-"}
              </dd>
            </div>
          </dl>
          <details className="mt-3">
            <summary className="cursor-pointer text-sm font-semibold text-primary">{t("แชทของงานนี้ ({n} ข้อความ)", { n: chats[i].length })}</summary>
            <ol className="mt-2 max-h-64 space-y-1 overflow-y-auto rounded-lg bg-muted/40 p-3 text-sm">
              {chats[i].length === 0 && <li className="text-muted-foreground">{t("ไม่มีข้อความ")}</li>}
              {chats[i].map((m) => (
                <li key={m.id}>
                  <span className="font-semibold">{m.senderId === d.customerId ? t("ลูกค้า") : t("ช่าง")}:</span> {m.body}
                </li>
              ))}
            </ol>
          </details>
          <AdminDisputeActions jobId={d.jobId} refundLabel={t("คืนเงินลูกค้า")} releaseLabel={t("จ่ายเงินช่าง")} />
        </li>
      ))}
    </ul>
  );
}

async function Slips() {
  const { t, tm } = await getI18n("app");
  const list = await adminPendingSlips();
  const problems = paymentMode() === "live" ? payConfigProblems() : [];
  const notice =
    paymentMode() !== "live" ? (
      <p role="note" className="mb-4 rounded-lg bg-muted px-3 py-2 text-sm text-foreground">{t("ยังเป็นโหมดจำลอง ลูกค้าส่งสลิปไม่ได้ จนกว่าจะตั้ง PAYMENT_MODE=live")}</p>
    ) : problems.length ? (
      <p role="alert" className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-destructive">
        {t("ตั้งค่าระบบรับชำระเงินไม่ครบ (ลูกค้ายังชำระเงินไม่ได้): {a}", { a: problems.join(", ") })}
      </p>
    ) : null;
  if (!list.length)
    return (
      <>
        {notice}
        <EmptyState title={t("ไม่มีสลิปรอตรวจ")} text={t("สลิปที่ระบบตรวจอัตโนมัติไม่ได้จะขึ้นที่นี่ ตรวจยอดในแอปธนาคารก่อนกดยืนยัน")} />
      </>
    );
  return (
    <>
      {notice}
    <ul className="space-y-4">
      {list.map((s) => (
        <li key={s.id} className={card}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-semibold text-foreground">{s.jobTitle}</h2>
              <p className="text-sm text-muted-foreground">
                {s.customer} · {fmtPhone(s.phone)} · {timeAgo(s.createdAt, t)}
              </p>
            </div>
            <p className="text-xl font-bold tabular-nums text-foreground">{baht(s.amount, t)}</p>
          </div>
          <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">{tm(s.note)}</p>
          {s.imageUrl && (
            <a href={s.imageUrl} target="_blank" rel="noreferrer" className="mt-3 inline-block">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.imageUrl} alt={t("สลิปการโอนเงิน")} className="max-h-72 rounded-lg border border-border" />
            </a>
          )}
          <AdminSlipActions id={s.id} />
        </li>
      ))}
    </ul>
    </>
  );
}

async function HeldPartsList() {
  const { t } = await getI18n("app");
  const list = await adminHeldParts();
  if (!list.length)
    return <EmptyState title={t("ไม่มีค่าอะไหล่รอซื้อ")} text={t("เมื่อลูกค้าจ่ายมัดจำที่มีอะไหล่ ยอดค่าอะไหล่จะพักไว้ที่ศูนย์และขึ้นที่นี่")} />;
  return (
    <ul className="space-y-4">
      {list.map((p) => (
        <li key={p.id} className={card}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-semibold text-foreground">
                <Link href={`/jobs/${p.jobId}`} className="hover:underline">
                  {p.jobTitle}
                </Link>
              </h2>
              <p className="text-sm text-muted-foreground">
                {t("ออกบิลในชื่อ")} {p.customer} · {fmtPhone(p.phone)} · {timeAgo(p.createdAt, t)}
              </p>
            </div>
            <p className="text-xl font-bold tabular-nums text-foreground">{baht(p.amount, t)}</p>
          </div>
          {p.parts.length > 0 && (
            <ul className="mt-3 space-y-1 rounded-lg bg-muted/60 px-3 py-2 text-sm text-foreground">
              {p.parts.map((x, i) => (
                <li key={i}>
                  {x.name} × {x.qty} · {(x.qty * x.unitPrice).toLocaleString("th-TH")} {t("บาท")}
                </li>
              ))}
            </ul>
          )}
          <AdminPartsActions id={p.id} max={CENTER_NOTE_MAX} />
        </li>
      ))}
    </ul>
  );
}

async function Withdrawals() {
  const { t } = await getI18n("app");
  const list = await adminListWithdrawals();
  if (!list.length) return <EmptyState title={t("ไม่มีคำขอถอนเงิน")} text={t("คำขอถอนเงินของช่างจะขึ้นที่นี่")} />;
  return (
    <ul className="space-y-3">
      {list.map((w) => (
        <li key={w.id} className={`${card} flex flex-wrap items-center justify-between gap-3`}>
          <div>
            <p className="text-xl font-bold tabular-nums text-foreground">{baht(w.amount, t)}</p>
            <p className="text-sm text-muted-foreground">
              {w.bank ? (
                <>
                  {t(BANKS[w.bank.code] ?? w.bank.code)} ·{" "}
                  <span className="font-semibold tabular-nums text-foreground">{w.bank.number}</span>{" "}{t("· ชื่อบัญชี")}{" "}{w.bank.name}
                </>
              ) : (
                <>{t("พร้อมเพย์")}{" "}{fmtPhone(w.phone)}</>
              )}
              <br />
              {w.name} · {timeAgo(w.createdAt, t)}
            </p>
          </div>
          <div className="flex gap-2">
            <ActionButton
              url={`/api/admin/withdrawals/${w.id}`}
              body={{ status: "paid" }}
              label={t("โอนแล้ว")}
              variant="success"
              size="sm"
              confirmText={t("ยืนยันว่าโอน {amount} บาทให้ {name} แล้ว?", { amount: w.amount.toLocaleString("en-US"), name: w.name })}
            />
            <ActionButton
              url={`/api/admin/withdrawals/${w.id}`}
              body={{ status: "rejected" }}
              label={t("ปฏิเสธ")}
              variant="danger"
              size="sm"
              confirmText={t("ปฏิเสธคำขอถอนนี้? ยอดจะกลับเข้ากระเป๋าช่าง")}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

async function Users({ q, meId }: { q: string; meId: string }) {
  const { t } = await getI18n("app");
  const list = await adminListUsers(q);
  return (
    <>
      <form className="mb-4 flex gap-2" role="search">
        <input type="hidden" name="tab" value="users" />
        <label htmlFor="q" className="sr-only">
          {t("ค้นหาผู้ใช้")}
        </label>
        <input
          id="q"
          name="q"
          defaultValue={q}
          placeholder={t("ค้นหาเบอร์หรือชื่อ")}
          className="h-11 flex-1 rounded-xl border border-border bg-card px-4 focus:border-primary focus:outline-none focus:ring-4 focus:ring-violet-100"
        />
        <button className="h-11 cursor-pointer rounded-xl btn-brand px-5 text-sm font-semibold">
          {t("ค้นหา")}
        </button>
      </form>
      {list.length === 0 ? (
        <EmptyState title={t("ไม่พบผู้ใช้")} text={t("ลองค้นหาด้วยคำอื่น")} />
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
          {list.map((u) => (
            <li key={u.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
              <div>
                <p className="font-medium text-foreground">
                  {u.name}{" "}
                  {u.phone && isAdmin({ phone: u.phone }) ? (
                    <span className="ml-1 rounded-full bg-violet-100 px-2 py-0.5 text-xs font-semibold text-primary">{t("แอดมิน")}</span>
                  ) : (
                    <span className="text-sm font-normal text-muted-foreground">
                      · {u.role === "technician" ? t("ช่าง") : t("ผู้ใช้บริการ")}
                    </span>
                  )}
                </p>
                <p className="text-sm text-muted-foreground">
                  {u.phone ? fmtPhone(u.phone) : t("ลบข้อมูลแล้ว")}{" "}{t("· สมัคร")}{" "}{timeAgo(u.createdAt, t)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {u.closedAt && <StatusBadge label={t("ปิดบัญชีแล้ว")} tone="bg-slate-200 text-slate-700" />}
                {u.bannedAt && <StatusBadge label={t("ถูกระงับ")} tone="bg-red-100 text-red-800" />}
                {u.id !== meId && u.role === "technician" && !u.hasPassword && !u.closedAt && !u.bannedAt && u.phone && (
                  <SetupCodeButton id={u.id} name={u.name} phone={u.phone} />
                )}
                {u.id !== meId &&
                  (u.bannedAt ? (
                    <ActionButton url={`/api/admin/users/${u.id}`} body={{ banned: false }} label={t("ยกเลิกระงับ")} variant="outline" size="sm" />
                  ) : (
                    <ActionButton
                      url={`/api/admin/users/${u.id}`}
                      body={{ banned: true }}
                      label={t("ระงับบัญชี")}
                      variant="danger"
                      size="sm"
                      confirmText={t("ระงับบัญชี {name}? ผู้ใช้จะเข้าสู่ระบบไม่ได้", { name: u.name })}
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
  const { t } = await getI18n("app");
  const list = await adminListJobs();
  if (!list.length) return <EmptyState title={t("ยังไม่มีงาน")} text={t("งานที่ลูกค้าสร้างจะขึ้นที่นี่")} />;
  return (
    <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      {list.map((j) => {
        const st = JOB_STATUS[j.status];
        return (
          <li key={j.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
            <div className="min-w-0">
              <p className="truncate font-medium text-foreground">{j.title}</p>
              <p className="text-sm text-muted-foreground">
                {t(j.category)} · {j.customer} · {timeAgo(j.createdAt, t)}
                {j.payment && ` · ${t("ชำระ {amount}", { amount: baht(j.payment.amount, t) })} (${j.payment.status === "held" ? t("พักไว้") : j.payment.status === "released" ? t("จ่ายช่างแล้ว") : t("คืนเงิน")})`}
                {j.payment?.receiptNo && (
                  <>
                    {" · "}
                    <Link href={`/jobs/${j.id}/receipts/${j.payment.receiptNo}`} className="font-medium underline underline-offset-2">
                      {j.payment.receiptNo}
                    </Link>
                  </>
                )}
              </p>
            </div>
            <StatusBadge label={t(st.label)} tone={st.tone} />
          </li>
        );
      })}
    </ul>
  );
}
