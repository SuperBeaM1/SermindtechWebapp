import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Award, CalendarDays, CheckCircle2, Clock, GraduationCap, MapPin, Navigation, Phone, Zap } from "lucide-react";
import { AppHeader, StatusBadge } from "@/components/AppHeader";
import { AcceptOfferButton, JobStatusButton, MyOfferPanel, OfferForm, ReviewForm } from "@/components/JobActions";
import { ActionButton } from "@/components/ActionButton";
import { VerifiedBadge } from "@/components/VerifiedBadge";
import { getDispute, getPayment } from "@/lib/platform";
import { DisputeForm } from "@/components/DisputeForm";
import { feeOf } from "@/lib/platform-shared";
import { RatingSummary, Stars } from "@/components/Stars";
import { getCurrentUser } from "@/lib/auth";
import { getJob, getMyOffer, getReview, listMessages, listOffers } from "@/lib/jobs-db";
import { ChatPanel } from "@/components/ChatPanel";
import { JOB_MODES, JOB_STATUS, baht, timeAgo } from "@/lib/jobs";

// Session-dependent page: render per request.
export const instant = false;

export const metadata = { title: "รายละเอียดงาน | SermindTech" };

const fmtPhone = (p: string) => `${p.slice(0, 3)}-${p.slice(3, 6)}-${p.slice(6)}`;
const card = "rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6";

export default async function JobPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string }>;
}) {
  const [{ id }, { created }] = await Promise.all([params, searchParams]);
  // Session and job load together; everything else loads in one parallel round below.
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
  const [myOffer, offers, review, payment, dispute, messages] = await Promise.all([
    isTech ? getMyOffer(job.id, user.id) : null,
    isOwner ? listOffers(job.id) : [],
    job.status === "completed" && showPrivate ? getReview(job.id) : null,
    paid ? getPayment(job.id) : null,
    paid ? getDispute(job.id) : null,
    chatOpen ? listMessages(job.id) : [],
  ]);
  // Customers only see their own jobs; technicians see open jobs, or closed ones they offered on.
  if (!isOwner && !(isTech && (job.status === "open" || myOffer))) notFound();

  const accepted = offers.find((o) => o.status === "accepted");
  const payLabel = (p: NonNullable<typeof payment>) =>
    p.status === "held" ? "พักไว้ที่ระบบ" : p.status === "released" ? "โอนให้ช่างแล้ว" : "คืนเงินให้ลูกค้าแล้ว";
  const reviewBlock = review && (
    <div className="mt-4 rounded-xl bg-amber-50 p-4">
      <Stars value={review.rating} size="size-5" />
      {review.comment && <p className="mt-2 text-sm text-foreground">&ldquo;{review.comment}&rdquo;</p>}
      <p className="mt-2 text-xs text-muted-foreground">รีวิวเมื่อ {timeAgo(review.createdAt)}</p>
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
          <ArrowLeft className="size-4" aria-hidden /> {isOwner ? "งานของฉัน" : "เรดาร์รับงาน"}
        </Link>

        {created && (
          <p role="status" className="mt-3 flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900">
            <CheckCircle2 className="size-5" aria-hidden /> ประกาศงานแล้ว ช่างที่ตรงกับประเภทงานจะเห็นงานนี้และเสนอราคาเข้ามา
          </p>
        )}

        <div className="mt-4 grid gap-6 lg:grid-cols-[1fr_360px]">
          <div className="space-y-6">
            <section className={card}>
              <div className="flex flex-wrap items-center gap-2">
                {job.mode === "express" && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2.5 py-0.5 text-xs font-semibold text-orange-800">
                    <Zap className="size-3.5" aria-hidden /> {JOB_MODES.express.label}
                  </span>
                )}
                {job.mode === "project" && (
                  <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-xs font-semibold text-sky-900">{JOB_MODES.project.label}</span>
                )}
                <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-xs font-medium text-violet-800">{job.category}</span>
                <span className="ml-auto">
                  <StatusBadge label={st.label} tone={st.tone} />
                </span>
              </div>
              <h1 className="mt-3 text-2xl font-bold text-foreground">{job.title}</h1>
              <p className="mt-1 text-xl font-bold text-primary">
                {baht(job.budgetMin)} – {baht(job.budgetMax)}
              </p>
              <p className="mt-4 whitespace-pre-line leading-relaxed text-foreground">{job.description}</p>

              {photos.length > 0 && (
                <ul className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {photos.map((src, i) => (
                    <li key={src}>
                      <a href={src} target="_blank" rel="noopener noreferrer" className="block overflow-hidden rounded-xl border border-border">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={src} alt={`รูปปัญหาที่ ${i + 1}`} className="aspect-square w-full object-cover transition-transform hover:scale-105" />
                      </a>
                    </li>
                  ))}
                </ul>
              )}

              <dl className="mt-6 grid gap-4 border-t border-border pt-5 sm:grid-cols-2">
                <div className="flex gap-3">
                  <MapPin className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
                  <div>
                    <dt className="text-sm text-muted-foreground">พื้นที่</dt>
                    <dd className="font-medium text-foreground">{job.area}</dd>
                    {showPrivate && job.addressDetail && <dd className="text-sm text-foreground">{job.addressDetail}</dd>}
                    {!showPrivate && <dd className="text-xs text-muted-foreground">ที่อยู่ละเอียดจะแสดงเมื่อลูกค้าเลือกคุณ</dd>}
                  </div>
                </div>
                <div className="flex gap-3">
                  <Clock className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
                  <div>
                    <dt className="text-sm text-muted-foreground">ประกาศเมื่อ</dt>
                    <dd className="font-medium text-foreground">{timeAgo(job.createdAt)}</dd>
                  </div>
                </div>
                {job.neededBy && (
                  <div className="flex gap-3">
                    <CalendarDays className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
                    <div>
                      <dt className="text-sm text-muted-foreground">ต้องการให้เสร็จภายใน</dt>
                      <dd className="font-medium text-foreground">
                        {new Date(job.neededBy).toLocaleDateString("th-TH", { dateStyle: "long" })}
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
                  <Navigation className="size-4" aria-hidden /> นำทางด้วย Google Maps
                </a>
              )}
            </section>

            {isOwner && (
              <section className={card} aria-labelledby="offers-title">
                <h2 id="offers-title" className="text-lg font-semibold text-foreground">
                  ข้อเสนอจากช่าง ({offers.length})
                </h2>
                {offers.length === 0 ? (
                  <p className="mt-3 text-sm text-muted-foreground">ยังไม่มีช่างเสนอราคา เมื่อมีข้อเสนอจะแสดงที่นี่</p>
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
                                  <GraduationCap className="size-4" aria-hidden /> {o.technician.educationLevel}
                                </span>
                              )}
                              {o.technician.experienceYears !== null && <span>ประสบการณ์ {o.technician.experienceYears} ปี</span>}
                              <span className="inline-flex items-center gap-1">
                                <Award className="size-4" aria-hidden /> {o.technician.certCount} ใบรับรอง
                              </span>
                            </p>
                          </div>
                          <p className="text-xl font-bold text-primary">{baht(o.price)}</p>
                        </div>
                        {o.message && <p className="mt-2 text-sm text-foreground">&ldquo;{o.message}&rdquo;</p>}
                        <div className="mt-3">
                          {job.status === "open" && o.status === "pending" && (
                            <AcceptOfferButton offerId={o.id} name={o.technician.name} />
                          )}
                          {o.status === "accepted" && (
                            <p className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-800">
                              <CheckCircle2 className="size-5" aria-hidden /> ช่างที่คุณเลือก · โทร {fmtPhone(o.technician.phone)}
                            </p>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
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
                <h2 className="font-semibold text-foreground">จัดการงาน</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {job.status === "open" && "เลือกช่างจากข้อเสนอ หรือยกเลิกงานถ้าไม่ต้องการแล้ว"}
                  {job.status === "assigned" &&
                    (payment
                      ? `${accepted?.technician.name ?? "ช่าง"} รับงานแล้ว เงินพักไว้ที่ระบบ กดยืนยันเมื่องานเสร็จเพื่อจ่ายช่าง`
                      : `เลือก ${accepted?.technician.name ?? "ช่าง"} แล้ว ชำระเงินเข้าระบบเพื่อให้ช่างเริ่มงาน หรือยกเลิกถ้าเปลี่ยนใจ`)}
                  {job.status === "completed" && "งานนี้เสร็จสิ้นแล้ว"}
                  {job.status === "cancelled" && "งานนี้ถูกยกเลิกแล้ว"}
                </p>
                <div className="mt-4">
                  {job.status === "open" && <JobStatusButton jobId={job.id} to="cancelled" />}
                  {job.status === "assigned" && !payment && accepted && (
                    <div className="space-y-2">
                      <p className="text-2xl font-bold text-primary">{baht(accepted.price)}</p>
                      <ActionButton
                        url={`/api/jobs/${job.id}/pay`}
                        label="ชำระเงินเข้าระบบ (จำลอง)"
                        confirmText={`ชำระ ${accepted.price.toLocaleString("th-TH")} บาทเข้าระบบ? (ระบบจำลอง ไม่มีการตัดเงินจริง)`}
                      />
                      <p className="text-xs text-muted-foreground">เงินจะพักไว้ที่ระบบ และโอนให้ช่างเมื่อคุณยืนยันว่างานเสร็จ</p>
                      <div className="pt-2">
                        <JobStatusButton jobId={job.id} to="cancelled" />
                      </div>
                    </div>
                  )}
                  {job.status === "assigned" && payment && <JobStatusButton jobId={job.id} to="completed" />}
                </div>
                {payment && (
                  <p className="mt-3 rounded-lg bg-muted/60 px-3 py-2 text-sm text-muted-foreground">
                    ชำระแล้ว {baht(payment.amount)} · {payLabel(payment)}
                  </p>
                )}
                {job.status === "completed" &&
                  accepted &&
                  (review ? (
                    <>
                      <h3 className="mt-2 text-sm font-medium text-muted-foreground">รีวิวของคุณ</h3>
                      {reviewBlock}
                    </>
                  ) : (
                    <div className="mt-2 border-t border-border pt-4">
                      <ReviewForm jobId={job.id} techName={accepted.technician.name} />
                    </div>
                  ))}
              </section>
            )}

            {showPrivate && (dispute || (job.status === "assigned" && payment?.status === "held")) && (
              <section className={card} aria-labelledby="dispute-title">
                <h2 id="dispute-title" className="font-semibold text-foreground">
                  {dispute ? "การแจ้งปัญหา" : "มีปัญหากับงานนี้?"}
                </h2>
                {dispute ? (
                  <div
                    className={`mt-3 rounded-lg px-3 py-2 text-sm ${dispute.status === "open" ? "bg-amber-50 text-amber-900" : "bg-muted/60 text-foreground"}`}
                  >
                    <p className="font-semibold">
                      {dispute.status === "open"
                        ? "รอแอดมินตัดสิน · เงินพักไว้ที่ระบบ"
                        : dispute.status === "refunded"
                          ? "ตัดสินแล้ว: คืนเงินให้ลูกค้า"
                          : "ตัดสินแล้ว: จ่ายเงินให้ช่าง"}
                    </p>
                    <p className="mt-1">
                      {dispute.openedBy === job.customerId ? "ลูกค้า" : "ช่าง"}แจ้ง: &ldquo;{dispute.reason}&rdquo;
                    </p>
                    {dispute.note && <p className="mt-1">เหตุผล: {dispute.note}</p>}
                  </div>
                ) : (
                  <>
                    <p className="mt-1 text-sm text-muted-foreground">
                      ลองคุยในแชทก่อน ถ้าตกลงกันไม่ได้ ส่งเรื่องให้แอดมินตัดสินได้ เงินจะพักไว้จนกว่าจะตัดสิน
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
                      <CheckCircle2 className="size-5" aria-hidden /> {job.status === "cancelled" ? "งานนี้ถูกยกเลิกแล้ว" : "คุณได้งานนี้"}
                    </h2>
                    <p className="mt-3 text-sm text-muted-foreground">ลูกค้า</p>
                    <p className="font-semibold text-foreground">
                      {customer.firstName} {customer.lastName}
                    </p>
                    {job.status !== "cancelled" && (
                      <a
                        href={`tel:${customer.phone}`}
                        className="mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary font-semibold text-on-primary hover:bg-primary-hover"
                      >
                        <Phone className="size-5" aria-hidden /> โทร {fmtPhone(customer.phone)}
                      </a>
                    )}
                    {myOffer && <p className="mt-3 text-sm text-muted-foreground">ราคาที่ตกลง {baht(myOffer.price)}</p>}
                    {myOffer && (
                      <p
                        className={`mt-2 rounded-lg px-3 py-2 text-sm ${payment ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-900"}`}
                      >
                        {!payment
                          ? job.status === "cancelled"
                            ? "ลูกค้ายกเลิกก่อนชำระเงิน"
                            : "รอลูกค้าชำระเงินเข้าระบบ"
                          : payment.status === "held"
                            ? `ลูกค้าชำระแล้ว · ได้รับ ${baht(payment.amount - payment.fee)} เมื่อปิดงาน`
                            : payment.status === "released"
                              ? `โอนเข้ากระเป๋าแล้ว ${baht(payment.amount - payment.fee)}`
                              : "คืนเงินให้ลูกค้าแล้ว"}
                        {!payment && job.status === "assigned" && ` · คุณจะได้รับ ${baht(myOffer.price - feeOf(myOffer.price))} หลังหักค่าบริการ`}
                      </p>
                    )}
                    {job.status === "completed" && (
                      <>
                        <h3 className="mt-5 text-sm font-medium text-muted-foreground">รีวิวจากลูกค้า</h3>
                        {reviewBlock ?? <p className="mt-1 text-sm text-muted-foreground">ลูกค้ายังไม่ได้รีวิว</p>}
                      </>
                    )}
                  </>
                ) : myOffer ? (
                  <>
                    <h2 className="font-semibold text-foreground">ข้อเสนอของคุณ</h2>
                    <p className="mt-2 text-2xl font-bold text-primary">{baht(myOffer.price)}</p>
                    {myOffer.message && <p className="mt-2 text-sm text-foreground">&ldquo;{myOffer.message}&rdquo;</p>}
                    <p className="mt-3 text-sm text-muted-foreground">
                      {myOffer.status === "pending" ? "รอลูกค้าเลือก" : "ลูกค้าเลือกช่างคนอื่นแล้ว"}
                    </p>
                    {myOffer.status === "pending" && job.status === "open" && (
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
                    <h2 className="font-semibold text-foreground">เสนอราคา</h2>
                    <p className="mt-1 text-sm text-muted-foreground">ลูกค้า: {customer.firstName} · เบอร์โทรจะแสดงเมื่อได้รับเลือก</p>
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
