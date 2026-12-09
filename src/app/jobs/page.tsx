import Link from "next/link";
import { redirect } from "next/navigation";
import { Plus } from "lucide-react";
import { AppHeader } from "@/components/AppHeader";
import { EmptyState, JobCard } from "@/components/JobCard";
import { getCurrentUser, preload } from "@/lib/auth";
import { listCustomerJobs } from "@/lib/jobs-db";

// Session-dependent page: render per request.
export const instant = false;

export const metadata = { title: "งานของฉัน | SermindTech" };

const newBtn =
  "inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-on-primary transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

export default async function MyJobsPage() {
  const data = preload(listCustomerJobs);
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "customer") redirect("/board");
  const jobs = (await data)!;
  const active = jobs.filter((j) => j.status === "open" || j.status === "assigned");
  const past = jobs.filter((j) => j.status === "completed" || j.status === "cancelled");

  return (
    <div className="min-h-dvh">
      <AppHeader role={user.role} />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold text-foreground sm:text-3xl">งานของฉัน</h1>
          <Link href="/jobs/new" className={newBtn}>
            <Plus className="size-4" aria-hidden /> สร้างงาน
          </Link>
        </div>

        {jobs.length === 0 ? (
          <div className="mt-8">
            <EmptyState
              title="ยังไม่มีงาน"
              text="สร้างงานแรก แล้วรอช่างเสนอราคา"
              action={
                <Link href="/jobs/new" className={newBtn}>
                  <Plus className="size-4" aria-hidden /> สร้างงาน
                </Link>
              }
            />
          </div>
        ) : (
          <>
            <h2 className="mt-8 text-lg font-semibold text-foreground">กำลังดำเนินการ ({active.length})</h2>
            <ul className="mt-4 grid gap-4 sm:grid-cols-2">
              {active.map((j) => (
                <JobCard key={j.id} job={j} />
              ))}
            </ul>
            {past.length > 0 && (
              <>
                <h2 className="mt-10 text-lg font-semibold text-foreground">ที่ผ่านมา ({past.length})</h2>
                <ul className="mt-4 grid gap-4 sm:grid-cols-2">
                  {past.map((j) => (
                    <JobCard key={j.id} job={j} />
                  ))}
                </ul>
              </>
            )}
          </>
        )}
      </main>
    </div>
  );
}
