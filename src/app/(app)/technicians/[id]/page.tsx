import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { MessageSquareQuote } from "lucide-react";
import { AppHeader } from "@/components/AppHeader";
import { VerifiedBadge } from "@/components/VerifiedBadge";
import { RatingSummary, Stars } from "@/components/Stars";
import { findUserById } from "@/lib/db";
import { getCurrentUser, getSessionUserId } from "@/lib/auth";
import { getRatings, listTechnicianPortfolio } from "@/lib/jobs-db";
import { getTechExtras } from "@/lib/tech-extras";
import { timeAgo } from "@/lib/jobs";
import { getI18n } from "@/i18n/server";

// Session-dependent page: render per request.
export const instant = false;

export async function generateMetadata() {
  const { t } = await getI18n("app");
  return { title: `${t("พอร์ตโฟลิโอช่าง")} | SermindTech` };
}

const card = "rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6";

/** What customers see of a technician: photo, name, job categories and reviews only. */
export default async function TechnicianPortfolioPage({ params }: { params: Promise<{ id: string }> }) {
  const { t } = await getI18n("app");
  const { id: raw } = await params;
  const id = raw === "me" ? await getSessionUserId() : raw;
  const target = id && /^[0-9a-f-]{36}$/i.test(id) ? id : null;
  // One round trip: viewer, profile, photo, ratings and finished jobs load together.
  const [viewer, tech, extras, ratingsRes, jobsRes] = await Promise.all([
    getCurrentUser(),
    target ? findUserById(target) : null,
    target ? getTechExtras(target) : null,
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
  const name = `${tech.firstName} ${tech.lastName}`;
  const photoUrl = extras?.photoUrl ?? null;

  return (
    <div className="min-h-dvh">
      <AppHeader role={viewer.role} />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-8">
        <section className={card}>
          <div className="flex flex-wrap items-center gap-5">
            {photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL
              <img src={photoUrl} alt={name} className="size-24 shrink-0 rounded-full object-cover ring-2 ring-violet-200" />
            ) : (
              <span aria-hidden className="flex size-24 shrink-0 items-center justify-center rounded-full bg-violet-100 text-3xl font-bold text-violet-700">
                {tech.firstName.slice(0, 1)}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-primary">{t("ช่างผ่านการคัดกรอง")}</p>
              <h1 className="mt-1 text-2xl font-bold text-foreground sm:text-3xl">{name}</h1>
              {tech.verifiedAt && (
                <p className="mt-2">
                  <VerifiedBadge size="md" />
                </p>
              )}
              <p className="mt-2">
                <RatingSummary rating={rating} />
              </p>
            </div>
            <dl className="grid grid-cols-2 gap-3 text-center">
              {[
                { label: t("งานสำเร็จ"), value: jobs.length },
                { label: t("รีวิว"), value: rating.count },
              ].map((s) => (
                <div key={s.label} className="flex min-w-20 flex-col-reverse rounded-xl bg-muted/60 px-3 py-2">
                  <dd className="text-xl font-bold text-foreground tabular-nums">{s.value}</dd>
                  <dt className="text-xs text-muted-foreground">{s.label}</dt>
                </div>
              ))}
            </dl>
          </div>
          <h2 className="mt-6 text-sm font-medium text-muted-foreground">{t("หมวดงาน")}</h2>
          <ul className="mt-2 flex flex-wrap gap-2">
            {p.skills.map((k) => (
              <li key={k} className="rounded-full bg-violet-100 px-3 py-1 text-sm font-medium text-violet-800">
                {t(k)}
              </li>
            ))}
          </ul>
          {isMe && (
            <p className="mt-5 rounded-xl bg-violet-50 px-4 py-3 text-sm text-violet-900">
              {t("นี่คือหน้าที่ลูกค้าเห็น: รูป ชื่อ หมวดงาน และรีวิวเท่านั้น ข้อมูลอื่นในโปรไฟล์เห็นได้เฉพาะทีมงาน")}{" "}
              <Link href="/profile/edit" className="font-semibold underline underline-offset-4">
                {t("แก้ไขโปรไฟล์")}
              </Link>
            </p>
          )}
        </section>

        <section className={`${card} mt-6`} aria-labelledby="reviews-title">
          <h2 id="reviews-title" className="flex items-center gap-2 font-semibold text-foreground">
            <MessageSquareQuote className="size-5 text-primary" aria-hidden />{" "}{t("รีวิวจากลูกค้า")}
          </h2>
          {reviewed.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">{t("ยังไม่มีรีวิว")}</p>
          ) : (
            <ul className="mt-4 divide-y divide-border">
              {reviewed.map((j) => (
                <li key={j.id} className="py-4 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Stars value={j.review!.rating} />
                    <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-xs font-medium text-violet-800">{t(j.category)}</span>
                    <span className="text-xs text-muted-foreground">{timeAgo(j.postedAt, t)}</span>
                  </div>
                  {j.review!.comment && <p className="mt-1.5 text-sm text-foreground">&ldquo;{j.review!.comment}&rdquo;</p>}
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
