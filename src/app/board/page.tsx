import Link from "next/link";
import { redirect } from "next/navigation";
import { AppHeader, StatusBadge } from "@/components/AppHeader";
import { EmptyState, JobCard } from "@/components/JobCard";
import { getCurrentUser } from "@/lib/auth";
import { listOpenJobs, listTechnicianOffers } from "@/lib/jobs-db";
import { baht } from "@/lib/jobs";
import { distanceKm } from "@/lib/platform-shared";
import { RadarControl } from "@/components/RadarControl";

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

export const metadata = { title: "เรดาร์รับงาน | SermindTech" };

const OFFER_STATUS = {
  pending: { label: "รอลูกค้าเลือก", tone: "bg-amber-100 text-amber-900" },
  accepted: { label: "ได้งานนี้", tone: "bg-emerald-100 text-emerald-900" },
  rejected: { label: "ไม่ได้รับเลือก", tone: "bg-slate-200 text-slate-700" },
} as const;

export default async function BoardPage({ searchParams }: { searchParams: Promise<{ tab?: string; all?: string; lat?: string; lng?: string; km?: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "technician") redirect("/jobs");
  const { tab, all, lat, lng, km } = await searchParams;
  const origin = parseOrigin(lat, lng, km);
  const mine = tab === "mine";
  const skills = user.technician?.skills ?? [];
  const showAll = all === "1" || skills.length === 0;

  const tabCls = (on: boolean) =>
    `inline-flex min-h-11 items-center rounded-lg px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-primary ${
      on ? "bg-primary text-on-primary" : "text-muted-foreground hover:bg-muted"
    }`;

  return (
    <div className="min-h-dvh">
      <AppHeader role={user.role} />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-8">
        <h1 className="text-2xl font-bold text-foreground sm:text-3xl">{mine ? "ข้อเสนอของฉัน" : "เรดาร์รับงาน"}</h1>
        <nav aria-label="มุมมอง" className="mt-5 flex gap-2">
          <Link href="/board" className={tabCls(!mine)} aria-current={!mine ? "page" : undefined}>
            งานที่เปิดรับ
          </Link>
          <Link href="/board?tab=mine" className={tabCls(mine)} aria-current={mine ? "page" : undefined}>
            ข้อเสนอของฉัน
          </Link>
        </nav>

        {mine ? <MyOffers technicianId={user.id} /> : <OpenJobs technicianId={user.id} skills={skills} showAll={showAll} origin={origin} />}
      </main>
    </div>
  );
}

async function OpenJobs({
  technicianId,
  skills,
  showAll,
  origin,
}: {
  technicianId: string;
  skills: string[];
  showAll: boolean;
  origin: Origin;
}) {
  const all = (await listOpenJobs(technicianId, showAll ? undefined : skills)).map((j) => ({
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
          {showAll ? "แสดงงานทุกประเภท · " : `แสดงเฉพาะงานที่ตรงกับทักษะของคุณ (${skills.join(", ")}) · `}
          <Link href={showAll ? "/board" : "/board?all=1"} className="font-semibold text-primary hover:underline">
            {showAll ? "เฉพาะทักษะของฉัน" : "ดูทุกประเภท"}
          </Link>
        </p>
      )}
      {jobs.length === 0 ? (
        <div className="mt-6">
          <EmptyState title="ยังไม่มีงานเปิดรับ" text="งานใหม่จะขึ้นที่นี่ ลองดูทุกประเภทงาน หรือกลับมาใหม่ภายหลัง" />
        </div>
      ) : (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2">
          {jobs.map((j) => (
            <JobCard
              key={j.id}
              job={j}
              extra={
                <>
                  {origin && (
                    <p className="mt-2 text-sm font-semibold text-primary">
                      {j.distance !== null ? `ห่าง ${j.distance < 1 ? "<1" : j.distance.toFixed(1)} กม.` : "ไม่ระบุตำแหน่ง"}
                    </p>
                  )}
                  {j.myOffer && (
                    <p className="mt-3 border-t border-border pt-3 text-sm text-muted-foreground">
                      คุณเสนอไว้ <span className="font-semibold text-foreground">{baht(j.myOffer.price)}</span>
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
  const offers = await listTechnicianOffers(technicianId);
  if (!offers.length)
    return (
      <div className="mt-6">
        <EmptyState title="ยังไม่ได้เสนอราคางานไหน" text="เปิดงานในเรดาร์รับงานแล้วกดส่งข้อเสนอ" />
      </div>
    );
  return (
    <ul className="mt-6 grid gap-4 sm:grid-cols-2">
      {offers.map((o) => (
        <JobCard
          key={o.job.id}
          job={{ ...o.job, offerCount: -1 }}
          extra={
            <p className="mt-3 flex items-center justify-between gap-2 border-t border-border pt-3 text-sm">
              <span className="text-muted-foreground">
                เสนอ <span className="font-semibold text-foreground">{baht(o.price)}</span>
              </span>
              <StatusBadge {...OFFER_STATUS[o.status]} />
            </p>
          }
        />
      ))}
    </ul>
  );
}
