import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Award, BadgeCheck, Briefcase, Cake, Clock, GraduationCap, MapPin, School } from "lucide-react";
import { AppHeader } from "@/components/AppHeader";
import { VerifiedBadge } from "@/components/VerifiedBadge";
import { RatingSummary, Stars } from "@/components/Stars";
import { findUserById } from "@/lib/db";
import { getCurrentUser, getSessionUserId } from "@/lib/auth";
import { getRatings, listTechnicianPortfolio } from "@/lib/jobs-db";
import { timeAgo } from "@/lib/jobs";
import { ageFrom } from "@/lib/technician";

// Session-dependent page: render per request.
export const instant = false;

export const metadata = { title: "พอร์ตโฟลิโอช่าง | SermindTech" };

const card = "rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6";

export default async function TechnicianPortfolioPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: raw } = await params;
  const id = raw === "me" ? await getSessionUserId() : raw;
  const target = id && /^[0-9a-f-]{36}$/i.test(id) ? id : null;
  // One round trip: viewer, profile, ratings and portfolio load together.
  const [viewer, tech, ratingsRes, jobsRes] = await Promise.all([
    getCurrentUser(),
    target ? findUserById(target) : null,
    target ? getRatings([target]) : null,
    target ? listTechnicianPortfolio(target) : null,
  ]);
  if (!viewer) redirect("/login");
  if (!tech || tech.role !== "technician" || !tech.technician || tech.closedAt) notFound();

  const p = tech.technician;
  const isMe = viewer.id === tech.id;
  const [ratings, jobs] = [ratingsRes!, jobsRes!];
  const rating = ratings.get(tech.id) ?? { avg: 0, count: 0 };
  const reviewed = jobs.filter((j) => j.review);

  const facts = [
    { icon: Cake, label: "อายุ", value: `${ageFrom(p.birthDate)} ปี` },
    { icon: GraduationCap, label: "การศึกษา", value: `${p.educationLevel} ${p.major} (${p.educationStatus})` },
    { icon: School, label: "สถาบัน", value: p.institution },
    { icon: Clock, label: "ประสบการณ์", value: `${p.experienceYears} ปี` },
    { icon: MapPin, label: "พื้นที่ให้บริการ", value: p.serviceArea },
  ];

  return (
    <div className="min-h-dvh">
      <AppHeader role={viewer.role} />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-8">
        <section className={card}>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-primary">ช่างนักศึกษา / ช่างจบใหม่</p>
              <h1 className="mt-1 text-2xl font-bold text-foreground sm:text-3xl">
                {tech.firstName} {tech.lastName}
              </h1>
              {tech.verifiedAt && (
                <p className="mt-2">
                  <VerifiedBadge size="md" />
                </p>
              )}
              <p className="mt-2">
                <RatingSummary rating={rating} />
              </p>
            </div>
            <dl className="grid grid-cols-3 gap-3 text-center">
              {[
                { label: "งานสำเร็จ", value: jobs.length },
                { label: "รีวิว", value: rating.count },
                { label: "ใบรับรอง", value: p.certificates.length },
              ].map((s) => (
                <div key={s.label} className="flex min-w-20 flex-col-reverse rounded-xl bg-muted/60 px-3 py-2">
                  <dd className="text-xl font-bold text-foreground tabular-nums">{s.value}</dd>
                  <dt className="text-xs text-muted-foreground">{s.label}</dt>
                </div>
              ))}
            </dl>
          </div>
          {isMe && (
            <p className="mt-4 rounded-xl bg-violet-50 px-4 py-3 text-sm text-violet-900">
              นี่คือหน้าที่ลูกค้าเห็นเมื่อกดดูโปรไฟล์คุณจากข้อเสนอ เบอร์โทรของคุณจะไม่แสดงที่นี่{" "}
              <Link href="/profile/edit" className="font-semibold underline underline-offset-4">
                แก้ไขโปรไฟล์
              </Link>
            </p>
          )}
        </section>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
          <div className="space-y-6">
            <section className={card} aria-labelledby="work-title">
              <h2 id="work-title" className="flex items-center gap-2 font-semibold text-foreground">
                <Briefcase className="size-5 text-primary" aria-hidden /> ผลงานที่ทำเสร็จ
              </h2>
              {jobs.length === 0 ? (
                <p className="mt-3 text-sm text-muted-foreground">ยังไม่มีงานที่ทำเสร็จบน SermindTech</p>
              ) : (
                <ul className="mt-4 divide-y divide-border">
                  {jobs.map((j) => (
                    <li key={j.id} className="py-4 first:pt-0 last:pb-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-xs font-medium text-violet-800">
                          {j.category}
                        </span>
                        <span className="text-xs text-muted-foreground">{timeAgo(j.postedAt)}</span>
                      </div>
                      <p className="mt-1.5 font-medium text-foreground">{j.title}</p>
                      {j.review ? (
                        <div className="mt-2">
                          <Stars value={j.review.rating} />
                          {j.review.comment && (
                            <p className="mt-1 text-sm text-muted-foreground">&ldquo;{j.review.comment}&rdquo;</p>
                          )}
                        </div>
                      ) : (
                        <p className="mt-1 text-sm text-muted-foreground">ลูกค้ายังไม่ได้รีวิว</p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
              {reviewed.length > 0 && reviewed.length < jobs.length && (
                <p className="mt-4 text-xs text-muted-foreground">
                  รีวิวแล้ว {reviewed.length} จาก {jobs.length} งาน
                </p>
              )}
            </section>

            {p.bio && (
              <section className={card}>
                <h2 className="font-semibold text-foreground">แนะนำตัว</h2>
                <p className="mt-2 whitespace-pre-line text-foreground">{p.bio}</p>
              </section>
            )}
          </div>

          <aside className="space-y-6">
            <section className={card}>
              <h2 className="font-semibold text-foreground">ข้อมูลช่าง</h2>
              <dl className="mt-4 space-y-4">
                {facts.map(({ icon: Icon, label, value }) => (
                  <div key={label} className="flex gap-3">
                    <Icon className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
                    <div>
                      <dt className="text-sm text-muted-foreground">{label}</dt>
                      <dd className="font-medium text-foreground">{value}</dd>
                    </div>
                  </div>
                ))}
              </dl>
              <h3 className="mt-6 text-sm font-medium text-muted-foreground">ทักษะ</h3>
              <ul className="mt-2 flex flex-wrap gap-2">
                {p.skills.map((k) => (
                  <li key={k} className="rounded-full bg-violet-100 px-3 py-1 text-sm font-medium text-violet-800">
                    {k}
                  </li>
                ))}
              </ul>
            </section>

            <section className={card}>
              <h2 className="flex items-center gap-2 font-semibold text-foreground">
                <BadgeCheck className="size-5 text-primary" aria-hidden /> ใบรับรอง
              </h2>
              {p.certificates.length ? (
                <ul className="mt-3 space-y-2">
                  {p.certificates.map((c, i) => (
                    <li key={i} className="flex items-start gap-3 rounded-xl bg-muted/60 px-4 py-3">
                      <Award className="mt-0.5 size-5 shrink-0 text-orange-500" aria-hidden />
                      <div className="min-w-0">
                        <p className="font-medium text-foreground">{c.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {[c.issuer, c.year].filter(Boolean).join(" · ") || "—"}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-muted-foreground">ยังไม่มีใบรับรอง</p>
              )}
            </section>
          </aside>
        </div>
      </main>
    </div>
  );
}
