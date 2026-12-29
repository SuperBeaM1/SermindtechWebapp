import Link from "next/link";
import { getI18n } from "@/i18n/server";
import { Clock, MapPin, PackageCheck, Truck, Users, Zap } from "lucide-react";
import { StatusBadge } from "./AppHeader";
import { CategoryTile } from "./category-art";
import { JOB_STATUS, baht, timeAgo } from "@/lib/jobs";
import type { JobListItem } from "@/lib/jobs-db";

export async function JobCard({ job, extra, forTech }: { job: JobListItem; extra?: React.ReactNode; forTech?: boolean }) {
  const { t } = await getI18n("app");
  const st = JOB_STATUS[job.status];
  return (
    <li>
      <Link
        href={`/jobs/${job.id}`}
        className="surface block rounded-2xl p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <div className="flex gap-4">
          <CategoryTile category={job.category} className="hidden sm:grid" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              {job.mode === "express" && (
                <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2.5 py-0.5 text-xs font-semibold text-orange-800">
                  <Zap className="size-3.5" aria-hidden />{" "}{t("ด่วน")}
                </span>
              )}
              <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-xs font-medium text-violet-800">{t(job.category)}</span>
              {job.handover === "pickup" && (
                <span className="inline-flex items-center gap-1 rounded-full bg-cyan-100 px-2.5 py-0.5 text-xs font-medium text-cyan-900">
                  <Truck className="size-3.5" aria-hidden /> {t("ช่างไปรับของ")}
                </span>
              )}
              {job.handover === "dropoff" && (
                <span className="inline-flex items-center gap-1 rounded-full bg-cyan-100 px-2.5 py-0.5 text-xs font-medium text-cyan-900">
                  <PackageCheck className="size-3.5" aria-hidden /> {t("ลูกค้าส่งเอง")}
                </span>
              )}
              <span className="ml-auto">
                <StatusBadge label={forTech && job.status === "quoted" ? t("รอลูกค้ายืนยันราคา") : t(st.label)} tone={st.tone} />
              </span>
            </div>
            <h3 className="mt-3 font-semibold text-foreground">{job.title}</h3>
            {job.budgetMax > 0 && (
              <p className="mt-1 text-lg font-bold text-primary">
                {baht(job.budgetMin, t)} – {baht(job.budgetMax, t)}
              </p>
            )}
            <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-4" aria-hidden /> {job.area}
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="size-4" aria-hidden /> {timeAgo(job.createdAt, t)}
              </span>
              {job.offerCount >= 0 && (
                <span className="inline-flex items-center gap-1">
                  <Users className="size-4" aria-hidden /> {job.offerCount}{" "}{t("ข้อเสนอ")}
                </span>
              )}
            </p>
          </div>
        </div>
        {extra}
      </Link>
    </li>
  );
}

export function EmptyState({ title, text, action }: { title: string; text: string; action?: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-12 text-center">
      <p className="font-semibold text-foreground">{title}</p>
      <p className="mt-1 text-sm text-muted-foreground">{text}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
