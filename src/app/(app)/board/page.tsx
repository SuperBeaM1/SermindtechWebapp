import { DISPATCH_MODE } from "@/lib/dispatch";
import Link from "next/link";
import { getI18n } from "@/i18n/server";
import { redirect } from "next/navigation";
import { AppHeader, StatusBadge } from "@/components/AppHeader";
import { EmptyState, JobCard } from "@/components/JobCard";
import { getCurrentUser, preload } from "@/lib/auth";
import { listOpenJobs, listTechnicianOffers, type JobListItem } from "@/lib/jobs-db";
import { baht } from "@/lib/jobs";
import { distanceKm } from "@/lib/platform-shared";
import { RadarControl } from "@/components/RadarControl";
import { TabbedSection } from "@/components/TabbedSection";

const RADII = [5, 10, 25, 50];
type Origin = { lat: number; lng: number; km: number } | null;

function parseOrigin(lat?: string, lng?: string, km?: string): Origin {
  const a = Number(lat);
  const b = Number(lng);
  if (!lat || !lng || !Number.isFinite(a) || !Number.isFinite(b) || Math.abs(a) > 90 || Math.abs(b) > 180) return null;
  const k = Number(km);
  return { lat: a, lng: b, km: RADII.includes(k) ? k : 10 };
}

// Session-dependent page: render per request.
export const instant = false;

export async function generateMetadata() {
  const { t } = await getI18n("app");
  return { title: `${t("เรดาร์รับงาน")} | SermindTech` };
}

const OFFER_STATUS = {
  pending: { label: "รอลูกค้าเลือก", tone: "bg-amber-100 text-amber-900" },
  accepted: { label: "ได้งานนี้", tone: "bg-emerald-100 text-emerald-900" },
  rejected: { label: "ไม่ได้รับเลือก", tone: "bg-slate-200 text-slate-700" },
} as const;

export default async function BoardPage({ searchParams }: { searchParams: Promise<{ tab?: string; all?: string; lat?: string; lng?: string; km?: string }> }) {
  const { t } = await getI18n("app");
  const { tab, all, lat, lng, km } = await searchParams;
  // Dispatch mode has no open board: admins assign work, so technicians only see their own jobs.
  if (DISPATCH_MODE && tab !== "mine") redirect("/board?tab=mine");
  const mine = tab === "mine";
  // The job list starts now, next to the user lookup: the skill filter happens inside the database.
  const jobs = mine ? null : preload((id) => listOpenJobs(id, all === "1"));
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "technician") redirect("/jobs");
  const origin = parseOrigin(lat, lng, km);
  const skills = user.technician?.skills ?? [];
  const showAll = all === "1" || skills.length === 0;

  return (
    <div className="min-h-dvh">
      <AppHeader role={user.role} />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-8">
        <h1 className="text-2xl font-bold text-foreground sm:text-3xl">{DISPATCH_MODE ? t("งานของฉัน") : mine ? t("ข้อเสนอของฉัน") : t("เรดาร์รับงาน")}</h1>
        <TabbedSection
          label={t("มุมมอง")}
          current={mine ? "mine" : "open"}
          tabs={[
            ...(DISPATCH_MODE ? [] : [{ key: "open", label: t("งานที่เปิดรับ"), href: "/board" }]),
            { key: "mine", label: t(DISPATCH_MODE ? "งานของฉัน" : "ข้อเสนอของฉัน"), href: "/board?tab=mine" },
          ]}
        >
        {mine ? <MyOffers technicianId={user.id} /> : <OpenJobs jobs={jobs!} skills={skills} showAll={showAll} origin={origin} />}
        </TabbedSection>
      </main>
    </div>
  );
}

async function OpenJobs({
  jobs: loading,
  skills,
  showAll,
  origin,
}: {
  jobs: Promise<JobListItem[] | null>;
  skills: string[];
  showAll: boolean;
  origin: Origin;
}) {
  const { t } = await getI18n("app");
  const all = ((await loading) ?? []).map((j) => ({
    ...j,
    distance: origin && j.lat !== null && j.lng !== null ? distanceKm(origin, { lat: j.lat, lng: j.lng }) : null,
  }));
  // With a location: jobs inside the radius sorted by distance, then jobs without a pin.
  const jobs = origin
    ? [
        ...all.filter((j) => j.distance !== null && j.distance <= origin.km).sort((a, b) => a.distance! - b.distance!),
        ...all.filter((j) => j.distance === null),
      ]
    : all;
  return (
    <>
      <RadarControl active={!!origin} km={origin?.km ?? 10} />
      {skills.length > 0 && (
        <p className="mt-5 text-sm text-muted-foreground">
          {showAll ? t("แสดงงานทุกประเภท") : t("แสดงเฉพาะงานที่ตรงกับทักษะของคุณ ({skills})", { skills: skills.map((k) => t(k)).join(", ") })}{" · "}
          <Link href={showAll ? "/board" : "/board?all=1"} className="font-semibold text-primary hover:underline">
            {showAll ? t("เฉพาะทักษะของฉัน") : t("ดูทุกประเภท")}
          </Link>
        </p>
      )}
      {jobs.length === 0 ? (
        <div className="mt-6">
          <EmptyState title={t("ยังไม่มีงานเปิดรับ")} text={t("งานใหม่จะขึ้นที่นี่ ลองดูทุกประเภทงาน หรือกลับมาใหม่ภายหลัง")} />
        </div>
      ) : (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2">
          {jobs.map((j) => (
            <JobCard forTech
              key={j.id}
              job={j}
              extra={
                <>
                  {origin && (
                    <p className="mt-2 text-sm font-semibold text-primary">
                      {j.distance !== null ? t("ห่าง {d} กม.", { d: j.distance < 1 ? "<1" : j.distance.toFixed(1) }) : t("ไม่ระบุตำแหน่ง")}
                    </p>
                  )}
                  {j.myOffer && (
                    <p className="mt-3 border-t border-border pt-3 text-sm text-muted-foreground">
                      {t("คุณเสนอไว้")}{" "}<span className="font-semibold text-foreground">{baht(j.myOffer.price, t)}</span>
                    </p>
                  )}
                </>
              }
            />
          ))}
        </ul>
      )}
    </>
  );
}

async function MyOffers({ technicianId }: { technicianId: string }) {
  const { t } = await getI18n("app");
  const offers = await listTechnicianOffers(technicianId);
  if (!offers.length)
    return (
      <div className="mt-6">
        <EmptyState title={t("ยังไม่ได้เสนอราคางานไหน")} text={t("เปิดงานในเรดาร์รับงานแล้วกดส่งข้อเสนอ")} />
      </div>
    );
  return (
    <ul className="mt-6 grid gap-4 sm:grid-cols-2">
      {offers.map((o) => (
        <JobCard forTech
          key={o.job.id}
          job={{ ...o.job, offerCount: -1 }}
          extra={
            <p className="mt-3 flex items-center justify-between gap-2 border-t border-border pt-3 text-sm">
              <span className="text-muted-foreground">
                {t("เสนอ")}{" "}<span className="font-semibold text-foreground">{baht(o.price, t)}</span>
              </span>
              {o.awaitingMe ? (
                <StatusBadge label={t("รอคุณกดรับงาน")} tone="bg-violet-100 text-violet-900" />
              ) : (
                <StatusBadge label={t(OFFER_STATUS[o.status].label)} tone={OFFER_STATUS[o.status].tone} />
              )}
            </p>
          }
        />
      ))}
    </ul>
  );
}
