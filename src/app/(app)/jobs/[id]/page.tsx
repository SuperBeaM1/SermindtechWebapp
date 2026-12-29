import Link from "next/link";
import { getI18n } from "@/i18n/server";
import { formatDate } from "@/i18n/core";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Award, CalendarDays, Camera, CheckCircle2, Clock, GraduationCap, MapPin, Navigation, PackageCheck, Phone, Truck, Zap } from "lucide-react";
import { AppHeader, StatusBadge } from "@/components/AppHeader";
import { AcceptOfferButton, JobStatusButton, MyOfferPanel, OfferForm, ReviewForm } from "@/components/JobActions";
import { ActionButton } from "@/components/ActionButton";
import { VerifiedBadge } from "@/components/VerifiedBadge";
import { getDispute, getPayments, payStage } from "@/lib/platform";
import { centerFee, splitDue } from "@/lib/split";
import { currentCenterRate } from "@/lib/settings";
import { payInfo, paymentMode } from "@/lib/payment-config";
import { getLatestSlip } from "@/lib/payments";
import { promptPayQrSvg } from "@/lib/promptpay";
import { PayPanel } from "@/components/PayPanel";
import { DisputeForm } from "@/components/DisputeForm";
import { RatingSummary, Stars } from "@/components/Stars";
import { getCurrentUser, getSessionUserId } from "@/lib/auth";
import { getJob, getMyOffer, getReview, isId, listHandoverPhotos, listMessages, listOffers } from "@/lib/jobs-db";
import { HandoverUpload } from "@/components/HandoverUpload";
import { ChatPanel } from "@/components/ChatPanel";
import { TechOfferResponse } from "@/components/TechOfferResponse";
import { QuoteRejectForm } from "@/components/QuoteRejectForm";
import { DISPATCH_MODE, adminThreadOpen } from "@/lib/dispatch";
import { getPendingQuote, getTechCard, listQuotes } from "@/lib/dispatch-db";
import { QUOTE_STATUS } from "@/lib/quote-math";
import { HANDOVERS, JOB_MODES, JOB_STATUS, MAX_HANDOVER_PHOTOS, baht, timeAgo } from "@/lib/jobs";

// Session-dependent page: render per request.
export const instant = false;

export async function generateMetadata() {
  const { t } = await getI18n("app");
  return { title: `${t("รายละเอียดงาน")} | SermindTech` };
}

const fmtPhone = (p: string) => `${p.slice(0, 3)}-${p.slice(3, 6)}-${p.slice(6)}`;
const card = "rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6";

export default async function JobPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string }>;
}) {
  const { t, tm, locale } = await getI18n("app");
  const [{ id }, { created }] = await Promise.all([params, searchParams]);
  // Everything that only needs the job id starts now, next to the session and the job, so the page waits
  // for one database round instead of two. What the viewer may see is decided below, once both are known.
  const sessionId = await getSessionUserId();
  const early = isId(id)
    ? Promise.all([
        sessionId ? getMyOffer(id, sessionId) : null,
        listOffers(id),
        getReview(id),
        getPayments(id),
        getDispute(id),
        listMessages(id),
        DISPATCH_MODE ? listMessages(id, "admin") : [],
        DISPATCH_MODE ? getPendingQuote(id) : null,
        DISPATCH_MODE ? listQuotes(id) : [],
      ])
    : null;
  early?.catch(() => {}); // the page may redirect or 404 before awaiting it: no unhandled rejection
  const [user, data] = await Promise.all([getCurrentUser(), getJob(id)]);
  if (!user) redirect("/login");
  if (!data) notFound();
  const { job, customer, photos } = data;

  const isOwner = user.id === job.customerId;
  const isAssignedTech = user.id === job.assignedTechnicianId;
  const isTech = user.role === "technician";
  const showPrivate = isOwner || isAssignedTech;
  const chatOpen = showPrivate && !!job.assignedTechnicianId && (job.status === "assigned" || job.status === "completed");
  const paid = showPrivate && job.status !== "open";
  const handoverOn = job.handover !== "onsite";
  const [loadedOffer, loadedOffers, loadedReview, loadedPayments, loadedDispute, loadedMessages, loadedAdminMessages, loadedQuote, loadedQuotes] = (await early)!;
  const myOffer = isTech ? loadedOffer : null;
  const offers = isOwner ? loadedOffers : [];
  const review = job.status === "completed" && showPrivate ? loadedReview : null;
  const pays = paid ? loadedPayments : [];
  const stage = payStage(pays);
  // Truthy once any money is in (old full payment, or a deposit).
  const payment = pays.length ? pays : null;
  const held = pays.some((p) => p.status === "held");
  const net = (st: string) => pays.filter((p) => p.status === st && !p.toCenter).reduce((sum, p) => sum + p.amount - p.fee, 0);
  const techNet = { held: net("held"), released: net("released") };
  const dispute = paid ? loadedDispute : null;
  const messages = chatOpen ? loadedMessages : [];
  // Customers only see their own jobs; technicians see open jobs, or closed ones they offered on.
  // Dispatch mode has no open board: technicians only see jobs an admin quoted or assigned to them.
  if (!isOwner && !(isTech && ((job.status === "open" && !DISPATCH_MODE) || myOffer))) notFound();
  const adminChat = DISPATCH_MODE && isOwner;
  const adminMessages = adminChat ? loadedAdminMessages : [];
  const quote = isOwner && job.status === "quoted" ? loadedQuote : null;
  // Customer, and a technician quoted or assigned on the job, see every quote version.
  const quoteHistory = (DISPATCH_MODE && (isOwner || isAssignedTech || myOffer?.status === "pending") ? loadedQuotes : []).filter(
    // The customer sees a pending quote only once its technician has accepted (the job is then quoted).
    (q) => !(isOwner && q.status === "pending" && job.status !== "quoted"),
  );
  // An admin picked a technician who has not answered yet.
  const awaitingTech = DISPATCH_MODE && job.status === "open" && !!loadedQuote && !loadedQuote.techAccepted;
  const mustAnswer = awaitingTech && isTech && myOffer?.status === "pending" && !!myOffer.quoted_by && !myOffer.tech_accepted_at;
  
  const accepted = offers.find((o) => o.status === "accepted");
  // Rate shown before the deposit locks it.
  const rateNowP = myOffer && !payment ? currentCenterRate() : null;
  // Real payments: PromptPay QR for the exact price. Simulated mode keeps the old one-click button.
  const live = paymentMode() === "live";
  const needsPay = isOwner && job.status === "assigned" && stage !== "paid" && !!accepted;
  const split = accepted ? splitDue(accepted) : null;
  const due = split ? (stage === "deposit" ? split.deposit : split.balance) : 0;
  const info = live && needsPay ? payInfo() : null;
  const [qrSvg, slip, handoverPhotos, techCard, rateNow] = await Promise.all([
    info && due > 0 ? promptPayQrSvg(info.promptPayId, due) : null,
    live && needsPay ? getLatestSlip(job.id) : null,
    showPrivate && handoverOn && job.status !== "open" ? listHandoverPhotos(job.id, job.customerId) : [],
    DISPATCH_MODE && isOwner ? getTechCard(quote?.technicianId ?? job.assignedTechnicianId ?? "") : null,
    rateNowP,
  ]);
  const payLabel = (p: (typeof pays)[number]) =>
    p.status === "held" ? t("พักไว้ที่ระบบ") : p.status === "released" ? t("โอนให้ช่างแล้ว") : t("คืนเงินให้ลูกค้าแล้ว");
  const reviewBlock = review && (
    <div className="mt-4 rounded-xl bg-amber-50 p-4">
      <Stars value={review.rating} size="size-5" />
      {review.comment && <p className="mt-2 text-sm text-foreground">&ldquo;{review.comment}&rdquo;</p>}
      <p className="mt-2 text-xs text-muted-foreground">{t("รีวิวเมื่อ")}{" "}{timeAgo(review.createdAt, t)}</p>
    </div>
  );
  const st = JOB_STATUS[job.status];
  const mapUrl = job.lat !== null ? `https://www.google.com/maps/search/?api=1&query=${job.lat},${job.lng}` : null;

  return (
    <div className="min-h-dvh">
      <AppHeader role={user.role} />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-8">
        <Link
          href={isOwner ? "/jobs" : "/board"}
          className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden /> {isOwner ? t("งานของฉัน") : t("เรดาร์รับงาน")}
        </Link>

        {created && (
          <p role="status" className="mt-3 flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900">
            <CheckCircle2 className="size-5" aria-hidden />{" "}{t("ประกาศงานแล้ว ช่างที่ตรงกับประเภทงานจะเห็นงานนี้และเสนอราคาเข้ามา")}
          </p>
        )}

        <div className="mt-4 grid gap-6 lg:grid-cols-[1fr_360px]">
          <div className="space-y-6">
            <section className={card}>
              <div className="flex flex-wrap items-center gap-2">
                {job.mode === "express" && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2.5 py-0.5 text-xs font-semibold text-orange-800">
                    <Zap className="size-3.5" aria-hidden /> {t(JOB_MODES.express.label)}
                  </span>
                )}
                {job.mode === "project" && (
                  <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-xs font-semibold text-sky-900">{t(JOB_MODES.project.label)}</span>
                )}
                <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-xs font-medium text-violet-800">{t(job.category)}</span>
                <span className="ml-auto">
                  <StatusBadge label={job.status === "quoted" && !isOwner ? t("รอลูกค้ายืนยันราคา") : t(st.label)} tone={st.tone} />
                </span>
              </div>
              <h1 className="mt-3 text-2xl font-bold text-foreground">{job.title}</h1>
              {job.budgetMax > 0 && (
                <p className="mt-1 text-xl font-bold text-primary">
                  {baht(job.budgetMin, t)} – {baht(job.budgetMax, t)}
                </p>
              )}
              <p className="mt-4 whitespace-pre-line leading-relaxed text-foreground">{job.description}</p>

              {photos.length > 0 && (
                <ul className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {photos.map((src, i) => (
                    <li key={src}>
                      <a href={src} target="_blank" rel="noopener noreferrer" className="block overflow-hidden rounded-xl border border-border">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={src} alt={t("รูปปัญหาที่ {n}", { n: i + 1 })} className="aspect-square w-full object-cover transition-transform hover:scale-105" />
                      </a>
                    </li>
                  ))}
                </ul>
              )}

              <dl className="mt-6 grid gap-4 border-t border-border pt-5 sm:grid-cols-2">
                <div className="flex gap-3">
                  <MapPin className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
                  <div>
                    <dt className="text-sm text-muted-foreground">{t("พื้นที่")}</dt>
                    <dd className="font-medium text-foreground">{job.area}</dd>
                    {showPrivate && job.addressDetail && <dd className="text-sm text-foreground">{job.addressDetail}</dd>}
                    {!showPrivate && <dd className="text-xs text-muted-foreground">{t("ที่อยู่ละเอียดจะแสดงเมื่อลูกค้าเลือกคุณ")}</dd>}
                  </div>
                </div>
                <div className="flex gap-3">
                  <Clock className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
                  <div>
                    <dt className="text-sm text-muted-foreground">{t("ประกาศเมื่อ")}</dt>
                    <dd className="font-medium text-foreground">{timeAgo(job.createdAt, t)}</dd>
                  </div>
                </div>
                {handoverOn && (
                  <div className="flex gap-3">
                    {job.handover === "pickup" ? (
                      <Truck className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
                    ) : (
                      <PackageCheck className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
                    )}
                    <div>
                      <dt className="text-sm text-muted-foreground">{t("การรับ-ส่งของ")}</dt>
                      <dd className="font-medium text-foreground">{t(HANDOVERS[job.handover].label)}</dd>
                      {isTech && !isAssignedTech && job.status === "open" && (
                        <dd className="text-xs text-muted-foreground">
                          {job.handover === "pickup"
                            ? t("ลูกค้าต้องการให้ช่างไปรับของ เสนอราคาเมื่อคุณอยู่ในพื้นที่ใกล้เคียง")
                            : t("ลูกค้าจะนำของมาส่งเอง นัดสถานที่กับลูกค้าทางแชทหลังได้รับเลือก")}
                        </dd>
                      )}
                    </div>
                  </div>
                )}
                {job.neededBy && (
                  <div className="flex gap-3">
                    <CalendarDays className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
                    <div>
                      <dt className="text-sm text-muted-foreground">{t("ต้องการให้เสร็จภายใน")}</dt>
                      <dd className="font-medium text-foreground">
                        {formatDate(`${job.neededBy}T12:00:00Z`, locale, { dateStyle: "long" })}
                      </dd>
                    </div>
                  </div>
                )}
              </dl>
              {showPrivate && mapUrl && (
                <a
                  href={mapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl border border-border px-4 text-sm font-semibold text-primary transition-colors hover:bg-violet-50"
                >
                  <Navigation className="size-4" aria-hidden />{" "}{t("นำทางด้วย Google Maps")}
                </a>
              )}
            </section>

            {showPrivate && handoverOn && (job.status === "assigned" || handoverPhotos.length > 0) && (
              <section className={card} aria-labelledby="handover-title">
                <h2 id="handover-title" className="flex items-center gap-2 font-semibold text-foreground">
                  <Camera className="size-5 text-primary" aria-hidden /> {t("รูปตอนรับ-ส่งของ")}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {job.handover === "pickup"
                    ? t("ช่างถ่ายรูปสภาพของตอนรับของจากลูกค้า เพื่อเป็นหลักฐานของทั้งสองฝ่าย")
                    : t("ลูกค้าถ่ายรูปสภาพของตอนนำมาส่งให้ช่าง เพื่อเป็นหลักฐานของทั้งสองฝ่าย")}
                </p>
                {handoverPhotos.length > 0 ? (
                  <>
                    <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                      {handoverPhotos.map((p, i) => (
                        <li key={p.id}>
                          <a href={p.url} target="_blank" rel="noopener noreferrer" className="block overflow-hidden rounded-xl border border-border">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={p.url} alt={t("รูปตอนรับ-ส่งของที่ {n}", { n: i + 1 })} className="aspect-square w-full object-cover transition-transform hover:scale-105" />
                          </a>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {p.byCustomer ? t("ลูกค้าถ่าย") : t("ช่างถ่าย")} · {timeAgo(p.createdAt, t)}
                          </p>
                        </li>
                      ))}
                    </ul>
                    {handoverPhotos.some((p) => p.note) && (
                      <ul className="mt-3 space-y-1 text-sm text-foreground">
                        {handoverPhotos
                          .filter((p) => p.note)
                          .map((p) => (
                            <li key={p.id}>
                              <span className="text-muted-foreground">{p.byCustomer ? t("ลูกค้าถ่าย") : t("ช่างถ่าย")}:</span> &ldquo;{p.note}&rdquo;
                            </li>
                          ))}
                      </ul>
                    )}
                  </>
                ) : (
                  <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
                    {(job.handover === "pickup" ? isAssignedTech : isOwner)
                      ? job.handover === "pickup"
                        ? t("ถ่ายรูปสภาพของตอนรับของจากลูกค้า แล้วกดส่งรูป")
                        : t("ถ่ายรูปสภาพของก่อนนำไปส่งให้ช่าง แล้วกดส่งรูป")
                      : job.handover === "pickup"
                        ? t("รอช่างถ่ายรูปตอนรับของ")
                        : t("รอลูกค้าถ่ายรูปตอนส่งของ")}
                  </p>
                )}
                {job.status === "assigned" &&
                  (job.handover === "pickup" ? isAssignedTech : isOwner) &&
                  handoverPhotos.length < MAX_HANDOVER_PHOTOS && (
                    <HandoverUpload jobId={job.id} remaining={MAX_HANDOVER_PHOTOS - handoverPhotos.length} />
                  )}
              </section>
            )}

            {isOwner && DISPATCH_MODE && job.status !== "completed" && job.status !== "cancelled" && (
              <section className={card} aria-labelledby="dispatch-title">
                <h2 id="dispatch-title" className="text-lg font-semibold text-foreground">
                  {job.status === "quoted" ? t("ราคาและช่างที่แอดมินจัดให้") : job.status === "declined" ? t("แอดมินไม่รับคำขอนี้") : t("ช่างของคุณ")}
                </h2>
                {job.status === "open" && awaitingTech && (
                  <p className="mt-3 rounded-lg bg-violet-50 px-3 py-2 text-sm text-violet-900">
                    {t("แอดมินเลือกช่างให้แล้ว กำลังรอช่างยืนยันคิว ราคาจะขึ้นที่หน้านี้เมื่อช่างรับงาน")}
                  </p>
                )}
                {job.status === "open" && !awaitingTech && (
                  <p className="mt-3 text-sm text-muted-foreground">
                    {job.contactPref === "call"
                      ? t("แอดมินจะโทรหาคุณที่ {phone} เพื่อคุยอาการ แล้วแจ้งราคาและช่างให้ที่หน้านี้", { phone: fmtPhone(customer.phone) })
                      : t("แอดมินจะตอบในแชทด้านล่าง คุยอาการให้ละเอียด แล้วแอดมินจะแจ้งราคาและช่างให้ที่หน้านี้")}
                  </p>
                )}
                {job.status === "declined" && job.declineReason && (
                  <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-900">&ldquo;{job.declineReason}&rdquo;</p>
                )}
                {techCard && (job.status === "quoted" || job.status === "assigned") && (
                  <div className="mt-4 flex items-center gap-4">
                    {techCard.photoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={techCard.photoUrl} alt={techCard.name} className="size-20 shrink-0 rounded-full object-cover ring-2 ring-violet-200" />
                    ) : (
                      <span className="grid size-20 shrink-0 place-items-center rounded-full bg-muted text-2xl font-bold text-muted-foreground">
                        {techCard.name.slice(0, 1)}
                      </span>
                    )}
                    <div>
                      <Link
                        href={`/technicians/${techCard.id}`}
                        className="font-semibold text-foreground underline-offset-4 hover:text-primary hover:underline focus-visible:outline-2 focus-visible:outline-primary"
                      >
                        {techCard.name}
                      </Link>
                      {techCard.verified && (
                        <span className="ml-2 align-middle">
                          <VerifiedBadge />
                        </span>
                      )}
                      {techCard.rating && <RatingSummary rating={techCard.rating} />}
                    </div>
                  </div>
                )}
                {quote && (
                  <>
                    <dl className="mt-4 space-y-1.5 rounded-xl bg-muted/60 p-4 text-sm">
                      <div className="flex justify-between">
                        <dt className="text-muted-foreground">{t("ค่าบริการ")}</dt>
                        <dd className="tabular-nums text-foreground">{baht(quote.servicePrice, t)}</dd>
                      </div>
                      {quote.travelKm !== null && (
                        <div className="flex justify-between">
                          <dt className="text-muted-foreground">{t("ค่าเดินทาง ({km} กม.)", { km: quote.travelKm })}</dt>
                          <dd className="tabular-nums text-foreground">{quote.travelFee ? baht(quote.travelFee, t) : t("ฟรี")}</dd>
                        </div>
                      )}
                      {quote.parts.map((p, i) => (
                        <div key={i} className="flex justify-between gap-3">
                          <dt className="text-muted-foreground">
                            {t("อะไหล่")}: {p.name} × {p.qty}
                          </dt>
                          <dd className="tabular-nums text-foreground">{baht(p.qty * p.unitPrice, t)}</dd>
                        </div>
                      ))}
                      <div className="flex justify-between border-t border-border pt-1.5 font-semibold">
                        <dt className="text-foreground">{t("รวม")}</dt>
                        <dd className="tabular-nums text-primary">{baht(quote.total, t)}</dd>
                      </div>
                    </dl>
                    <div className="mt-4 space-y-3">
                      <AcceptOfferButton
                        offerId={quote.offerId}
                        name={quote.technicianName}
                        label={t("ยืนยันราคาและไปชำระเงิน")}
                        confirmText={t("ยืนยันราคา {total} และให้ {name} ทำงานนี้?", { total: baht(quote.total, t), name: quote.technicianName })}
                      />
                      <QuoteRejectForm jobId={job.id} />
                    </div>
                  </>
                )}
              </section>
            )}

            {quoteHistory.length > 0 && (
              <section className={card} aria-labelledby="quotes-title">
                <h2 id="quotes-title" className="text-lg font-semibold text-foreground">
                  {t("ประวัติใบเสนอราคา")}
                </h2>
                <ul className="mt-3 divide-y divide-border text-sm">
                  {quoteHistory.map((q) => (
                    <li key={q.quoteNo}>
                      <Link href={`/jobs/${job.id}/quotes/${q.quoteNo}`} className="flex min-h-11 items-center justify-between gap-3 py-2 hover:text-primary">
                        <span>
                          <span className="font-mono">{q.quoteNo}</span>
                          <span className="text-muted-foreground"> · {t("ฉบับที่ {n}", { n: q.version })} · {t(QUOTE_STATUS[q.status]?.label ?? q.status)}</span>
                        </span>
                        <span className="shrink-0 tabular-nums font-semibold">{baht(q.total, t)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {isOwner && !DISPATCH_MODE && (
              <section className={card} aria-labelledby="offers-title">
                <h2 id="offers-title" className="text-lg font-semibold text-foreground">
                  {t("ข้อเสนอจากช่าง ({n})", { n: offers.length })}
                </h2>
                {offers.length === 0 ? (
                  <p className="mt-3 text-sm text-muted-foreground">{t("ยังไม่มีช่างเสนอราคา เมื่อมีข้อเสนอจะแสดงที่นี่")}</p>
                ) : (
                  <ul className="mt-4 space-y-3">
                    {offers.map((o) => (
                      <li
                        key={o.id}
                        className={`rounded-xl border p-4 ${o.status === "accepted" ? "border-emerald-300 bg-emerald-50" : "border-border"} ${o.status === "rejected" ? "opacity-60" : ""}`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <Link
                              href={`/technicians/${o.technician.id}`}
                              className="font-semibold text-foreground underline-offset-4 hover:text-primary hover:underline focus-visible:outline-2 focus-visible:outline-primary"
                            >
                              {o.technician.name}
                            </Link>
                            <p className="mt-0.5">
                              <RatingSummary rating={o.technician.rating} />
                              {o.technician.verified && (
                                <span className="ml-2 align-middle">
                                  <VerifiedBadge />
                                </span>
                              )}
                            </p>
                            <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted-foreground">
                              {o.technician.educationLevel && (
                                <span className="inline-flex items-center gap-1">
                                  <GraduationCap className="size-4" aria-hidden /> {t(o.technician.educationLevel)}
                                </span>
                              )}
                              {o.technician.experienceYears !== null && <span>{t("ประสบการณ์ {n} ปี", { n: o.technician.experienceYears })}</span>}
                              <span className="inline-flex items-center gap-1">
                                <Award className="size-4" aria-hidden /> {o.technician.certCount}{" "}{t("ใบรับรอง")}
                              </span>
                            </p>
                          </div>
                          <p className="text-xl font-bold text-primary">{baht(o.price, t)}</p>
                        </div>
                        {o.message && <p className="mt-2 text-sm text-foreground">&ldquo;{tm(o.message)}&rdquo;</p>}
                        <div className="mt-3">
                          {job.status === "open" && o.status === "pending" && (
                            <AcceptOfferButton offerId={o.id} name={o.technician.name} />
                          )}
                          {o.status === "accepted" && (
                            <p className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-800">
                              <CheckCircle2 className="size-5" aria-hidden />{" "}{t("ช่างที่คุณเลือก · โทร")}{" "}{fmtPhone(o.technician.phone)}
                            </p>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )}
            {adminChat && (
              <ChatPanel
                jobId={job.id}
                meId={user.id}
                otherName={t("แอดมิน SermindTech")}
                initial={adminMessages}
                canSend={adminThreadOpen(job.status)}
                closedText={job.status === "assigned" ? t("ช่างรับงานแล้ว คุยต่อกับช่างในแชทด้านล่าง ถ้ามีปัญหาใช้ปุ่มแจ้งปัญหา") : undefined}
                thread="admin"
                customerId={job.customerId}
              />
            )}
            {chatOpen && (
              <ChatPanel
                jobId={job.id}
                meId={user.id}
                otherName={isOwner ? (accepted?.technician.name ?? "ช่าง") : `${customer.firstName} ${customer.lastName}`}
                initial={messages}
                canSend={job.status === "assigned"}
              />
            )}
          </div>

          <aside className="space-y-6">
            {isOwner && (
              <section className={card}>
                <h2 className="font-semibold text-foreground">{t("จัดการงาน")}</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {job.status === "open" &&
                    (DISPATCH_MODE ? t("รอแอดมินติดต่อ ยกเลิกคำขอได้ถ้าไม่ต้องการแล้ว") : t("เลือกช่างจากข้อเสนอ หรือยกเลิกงานถ้าไม่ต้องการแล้ว"))}
                  {job.status === "quoted" && t("ตรวจราคาและช่าง แล้วกดยืนยันเพื่อชำระเงิน")}
                  {job.status === "declined" && t("แอดมินไม่รับคำขอนี้ ส่งคำขอใหม่ได้ทุกเมื่อ")}
                  {job.status === "assigned" &&
                    (stage === "paid"
                      ? t("{name} รับงานแล้ว เงินพักไว้ที่ระบบ กดยืนยันเมื่องานเสร็จเพื่อจ่ายช่าง", { name: accepted?.technician.name ?? t("ช่าง") })
                      : stage === "balance"
                        ? t("{name} เริ่มงานได้แล้ว จ่ายส่วนที่เหลือเมื่องานเสร็จ แล้วกดยืนยันว่างานเสร็จ", { name: accepted?.technician.name ?? t("ช่าง") })
                        : t("เลือก {name} แล้ว จ่ายมัดจำเพื่อให้ช่างเริ่มงาน หรือยกเลิกถ้าเปลี่ยนใจ", { name: accepted?.technician.name ?? t("ช่าง") }))}
                  {job.status === "completed" && t("งานนี้เสร็จสิ้นแล้ว")}
                  {job.status === "cancelled" && t("งานนี้ถูกยกเลิกแล้ว")}
                </p>
                <div className="mt-4">
                  {(job.status === "open" || job.status === "quoted") && <JobStatusButton jobId={job.id} to="cancelled" />}
                  {needsPay && accepted && split && (
                    <div className="space-y-2">
                      <p className="text-sm font-semibold text-foreground">
                        {stage === "deposit" ? t("จ่ายมัดจำ (ครั้งที่ 1 จาก 2)") : t("จ่ายส่วนที่เหลือ (ครั้งที่ 2 จาก 2)")}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {stage === "deposit"
                          ? t("ค่าแรงครึ่งหนึ่ง {labor} + ค่าเดินทาง {travel} + ค่าอะไหล่ {parts}", {
                              labor: baht(split.depositLabor, t),
                              travel: baht(accepted.travelFee, t),
                              parts: baht(accepted.partsTotal, t),
                            })
                          : t("ค่าแรงส่วนที่เหลือ {labor}", { labor: baht(split.balance, t) })}
                      </p>
                      {live ? (
                        info && qrSvg ? (
                          <PayPanel
                            jobId={job.id}
                            amount={due}
                            qrSvg={qrSvg}
                            bankName={info.bankName}
                            accountNo={info.accountNo}
                            accountName={info.accountName}
                            slip={slip?.transfer === stage ? slip : null}
                          />
                        ) : (
                          <p role="alert" className="text-sm text-destructive">{t("ระบบรับชำระเงินยังไม่พร้อมใช้งาน กรุณาติดต่อทีมงาน")}</p>
                        )
                      ) : (
                        <>
                          <p className="text-2xl font-bold text-primary">{baht(due, t)}</p>
                          <ActionButton
                            url={`/api/jobs/${job.id}/pay`}
                            label={t("ชำระเงินเข้าระบบ (จำลอง)")}
                            confirmText={t("ชำระ {amount} บาทเข้าระบบ? (ระบบจำลอง ไม่มีการตัดเงินจริง)", { amount: due.toLocaleString("en-US") })}
                          />
                          <p className="text-xs text-muted-foreground">{t("เงินจะพักไว้ที่ระบบ และโอนให้ช่างเมื่อคุณยืนยันว่างานเสร็จ")}</p>
                        </>
                      )}
                      {stage === "deposit" && (
                        <div className="pt-2">
                          <JobStatusButton jobId={job.id} to="cancelled" />
                        </div>
                      )}
                    </div>
                  )}
                  {job.status === "assigned" && stage === "paid" && <JobStatusButton jobId={job.id} to="completed" />}
                </div>
                {pays
                  .filter((p) => p.kind === "labor")
                  .map((p) => {
                    const parts = pays.find((x) => x.transfer === p.transfer && x.kind === "parts");
                    return (
                      <p key={p.id} className="mt-3 rounded-lg bg-muted/60 px-3 py-2 text-sm text-muted-foreground">
                        {p.transfer === "deposit" ? t("จ่ายมัดจำแล้ว") : p.transfer === "balance" ? t("จ่ายส่วนที่เหลือแล้ว") : t("ชำระแล้ว")}{" "}
                        {baht(p.amount + (parts?.amount ?? 0), t)} · {payLabel(p)}
                        {p.receiptNo && (
                          <>
                            {" · "}
                            <Link href={`/jobs/${job.id}/receipts/${p.receiptNo}`} className="font-medium text-primary underline underline-offset-2">
                              {t("ดูใบเสร็จ")}
                            </Link>
                          </>
                        )}
                      </p>
                    );
                  })}
                {job.status === "completed" &&
                  accepted &&
                  (review ? (
                    <>
                      <h3 className="mt-2 text-sm font-medium text-muted-foreground">{t("รีวิวของคุณ")}</h3>
                      {reviewBlock}
                    </>
                  ) : (
                    <div className="mt-2 border-t border-border pt-4">
                      <ReviewForm jobId={job.id} techName={accepted.technician.name} />
                    </div>
                  ))}
              </section>
            )}

            {showPrivate && (dispute || (job.status === "assigned" && held)) && (
              <section className={card} aria-labelledby="dispute-title">
                <h2 id="dispute-title" className="font-semibold text-foreground">
                  {dispute ? t("การแจ้งปัญหา") : t("มีปัญหากับงานนี้?")}
                </h2>
                {dispute ? (
                  <div
                    className={`mt-3 rounded-lg px-3 py-2 text-sm ${dispute.status === "open" ? "bg-amber-50 text-amber-900" : "bg-muted/60 text-foreground"}`}
                  >
                    <p className="font-semibold">
                      {dispute.status === "open"
                        ? t("รอแอดมินตัดสิน · เงินพักไว้ที่ระบบ")
                        : dispute.status === "refunded"
                          ? t("ตัดสินแล้ว: คืนเงินให้ลูกค้า")
                          : t("ตัดสินแล้ว: จ่ายเงินให้ช่าง")}
                    </p>
                    <p className="mt-1">
                      {dispute.openedBy === job.customerId ? t("ลูกค้าแจ้ง:") : t("ช่างแจ้ง:")} &ldquo;{dispute.reason}&rdquo;
                    </p>
                    {dispute.note && <p className="mt-1">{t("เหตุผล:")}{" "}{dispute.note}</p>}
                  </div>
                ) : (
                  <>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {t("ลองคุยในแชทก่อน ถ้าตกลงกันไม่ได้ ส่งเรื่องให้แอดมินตัดสินได้ เงินจะพักไว้จนกว่าจะตัดสิน")}
                    </p>
                    <div className="mt-3">
                      <DisputeForm jobId={job.id} />
                    </div>
                  </>
                )}
              </section>
            )}

            {isTech && (
              <section className={card}>
                {isAssignedTech ? (
                  <>
                    <h2 className="flex items-center gap-2 font-semibold text-emerald-800">
                      <CheckCircle2 className="size-5" aria-hidden /> {job.status === "cancelled" ? t("งานนี้ถูกยกเลิกแล้ว") : t("คุณได้งานนี้")}
                    </h2>
                    <p className="mt-3 text-sm text-muted-foreground">{t("ลูกค้า")}</p>
                    <p className="font-semibold text-foreground">
                      {customer.firstName} {customer.lastName}
                    </p>
                    {job.status !== "cancelled" && (
                      <a
                        href={`tel:${customer.phone}`}
                        className="mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl btn-brand font-semibold"
                      >
                        <Phone className="size-5" aria-hidden />{" "}{t("โทร")}{" "}{fmtPhone(customer.phone)}
                      </a>
                    )}
                    {myOffer && <p className="mt-3 text-sm text-muted-foreground">{t("ราคาที่ตกลง")}{" "}{baht(myOffer.price, t)}</p>}
                    {myOffer && (
                      <p
                        className={`mt-2 rounded-lg px-3 py-2 text-sm ${payment ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-900"}`}
                      >
                        {!payment
                          ? job.status === "cancelled"
                            ? t("ลูกค้ายกเลิกก่อนชำระเงิน")
                            : t("รอลูกค้าจ่ายมัดจำ")
                          : techNet.released === 0 && techNet.held === 0
                            ? t("คืนเงินให้ลูกค้าแล้ว")
                            : [
                                techNet.released > 0 && t("โอนเข้ากระเป๋าแล้ว {amount}", { amount: baht(techNet.released, t) }),
                                techNet.held > 0 && t("รอปิดงาน {amount}", { amount: baht(techNet.held, t) }),
                                stage === "balance" && job.status === "assigned" && t("รอลูกค้าจ่ายส่วนที่เหลือ"),
                              ]
                                .filter(Boolean)
                                .join(" · ")}
                        {!payment && job.status === "assigned" && rateNow !== null &&
                          ` · ${t("คุณจะได้รับ {amount} หลังหักค่าบริการ", {
                            // Parts money stays with the center, which buys the parts.
                            amount: baht(myOffer.price - (myOffer.parts_total ?? 0) - centerFee(myOffer.price - (myOffer.travel_fee ?? 0) - (myOffer.parts_total ?? 0), rateNow), t),
                          })}`}
                      </p>
                    )}
                    {job.status === "completed" && (
                      <>
                        <h3 className="mt-5 text-sm font-medium text-muted-foreground">{t("รีวิวจากลูกค้า")}</h3>
                        {reviewBlock ?? <p className="mt-1 text-sm text-muted-foreground">{t("ลูกค้ายังไม่ได้รีวิว")}</p>}
                      </>
                    )}
                  </>
                ) : myOffer ? (
                  <>
                    <h2 className="font-semibold text-foreground">
                      {mustAnswer ? t("แอดมินมอบงานนี้ให้คุณ") : DISPATCH_MODE ? t("ราคาที่แอดมินแจ้งลูกค้า") : t("ข้อเสนอของคุณ")}
                    </h2>
                    <p className="mt-2 text-2xl font-bold text-primary">{baht(myOffer.price, t)}</p>
                    {myOffer.message && <p className="mt-2 text-sm text-foreground">&ldquo;{tm(myOffer.message)}&rdquo;</p>}
                    {mustAnswer && rateNow !== null && (
                      <p className="mt-2 text-sm text-muted-foreground">
                        {t("คุณจะได้รับ {amount} หลังหักค่าบริการ", {
                          // Parts money stays with the center, which buys the parts.
                          amount: baht(myOffer.price - (myOffer.parts_total ?? 0) - centerFee(myOffer.price - (myOffer.travel_fee ?? 0) - (myOffer.parts_total ?? 0), rateNow), t),
                        })}
                      </p>
                    )}
                    <p className="mt-3 text-sm text-muted-foreground">
                      {myOffer.status === "pending"
                        ? DISPATCH_MODE
                          ? mustAnswer
                            ? t("ดูรายละเอียดงานแล้วกดรับงาน หรือปฏิเสธพร้อมบอกเหตุผล ลูกค้าจะเห็นราคาหลังคุณรับงาน")
                            : t("คุณรับงานแล้ว รอลูกค้ายืนยันราคา")
                          : t("รอลูกค้าเลือก")
                        : DISPATCH_MODE
                          ? t("งานนี้ถูกยกเลิกหรือมอบให้ช่างคนอื่นแล้ว")
                          : t("ลูกค้าเลือกช่างคนอื่นแล้ว")}
                    </p>
                    {mustAnswer && (
                      <div className="mt-4">
                        <TechOfferResponse jobId={job.id} />
                      </div>
                    )}
                    {!DISPATCH_MODE && myOffer.status === "pending" && job.status === "open" && (
                      <div className="mt-4">
                        <MyOfferPanel
                          jobId={job.id}
                          budgetMin={job.budgetMin}
                          budgetMax={job.budgetMax}
                          price={myOffer.price}
                          message={myOffer.message}
                        />
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <h2 className="font-semibold text-foreground">{t("เสนอราคา")}</h2>
                    <p className="mt-1 text-sm text-muted-foreground">{t("ลูกค้า")}: {customer.firstName} · {t("เบอร์โทรจะแสดงเมื่อได้รับเลือก")}</p>
                    <div className="mt-4">
                      <OfferForm jobId={job.id} budgetMin={job.budgetMin} budgetMax={job.budgetMax} />
                    </div>
                  </>
                )}
              </section>
            )}
          </aside>
        </div>
      </main>
    </div>
  );
}
