import { redirect } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import { JobForm } from "@/components/JobForm";
import { getCurrentUser } from "@/lib/auth";

// Session-dependent page: render per request.
export const instant = false;

export const metadata = { title: "สร้างงาน | SermindTech" };

export default async function NewJobPage({ searchParams }: { searchParams: Promise<{ mode?: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "customer") redirect("/board");
  const { mode } = await searchParams;

  return (
    <div className="min-h-dvh">
      <AppHeader role={user.role} />
      <main className="mx-auto max-w-2xl px-4 py-8 sm:px-8">
        <h1 className="text-2xl font-bold text-foreground sm:text-3xl">สร้างงานใหม่</h1>
        <p className="mt-2 text-muted-foreground">บอกปัญหาให้ละเอียด ช่างจะเสนอราคาได้แม่นขึ้น</p>
        <div className="mt-8">
          <JobForm initialMode={mode === "express" ? "express" : "project"} />
        </div>
      </main>
    </div>
  );
}
