import { redirect } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import { TopicArt } from "@/components/learn/LearnArt";
import { JobForm } from "@/components/JobForm";
import { getCurrentUser } from "@/lib/auth";
import { getI18n } from "@/i18n/server";
import { DISPATCH_MODE } from "@/lib/dispatch";
import { listCatalog } from "@/lib/catalog-db";

// Session-dependent page: render per request.
export const instant = false;

export async function generateMetadata() {
  const { t } = await getI18n("app");
  return { title: `${t(DISPATCH_MODE ? "แจ้งซ่อม / ปรึกษาอาการ" : "สร้างงาน")} | SermindTech` };
}

export default async function NewJobPage({ searchParams }: { searchParams: Promise<{ mode?: string }> }) {
  const { t } = await getI18n("app");
  const user = await getCurrentUser();
  if (!user) redirect(DISPATCH_MODE ? "/consult" : "/login");
  if (user.role !== "customer") redirect("/board");
  const { mode } = await searchParams;

  return (
    <div className="min-h-dvh">
      <AppHeader role={user.role} />
      <main className="mx-auto max-w-2xl px-4 py-8 sm:px-8">
        <h1 className="text-2xl font-bold text-foreground sm:text-3xl">{t(DISPATCH_MODE ? "แจ้งซ่อม / ปรึกษาอาการ" : "สร้างงานใหม่")}</h1>
        <p className="mt-2 text-muted-foreground">{t(DISPATCH_MODE ? "เล่าอาการให้เราฟัง แอดมินจะติดต่อกลับ แจ้งราคาและช่างให้คุณก่อนจ่ายเงิน" : "บอกปัญหาให้ละเอียด ช่างจะเสนอราคาได้แม่นขึ้น")}</p>
        <div className="mt-8">
          <JobForm
            initialMode={DISPATCH_MODE || mode === "express" ? "express" : "project"}
            phone={user.phone}
            catalog={DISPATCH_MODE ? await listCatalog({ activeOnly: true }) : []}
            modeArt={{
              express: <TopicArt slug="express" wide className="!rounded-none !ring-0" />,
              project: <TopicArt slug="project" wide className="!rounded-none !ring-0" />,
            }}
          />
        </div>
      </main>
    </div>
  );
}
