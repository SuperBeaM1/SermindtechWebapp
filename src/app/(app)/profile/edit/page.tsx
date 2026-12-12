import { redirect } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import { ProfileEditForm } from "@/components/ProfileEditForm";
import { TechnicianExtras } from "@/components/TechnicianExtras";
import { getTechExtras } from "@/lib/tech-extras";
import { getCurrentUser } from "@/lib/auth";
import { getI18n } from "@/i18n/server";

// Session-dependent page: render per request.
export const instant = false;

export async function generateMetadata() {
  const { t } = await getI18n("app");
  return { title: `${t("แก้ไขโปรไฟล์")} | SermindTech` };
}

export default async function EditProfilePage() {
  const { t } = await getI18n("app");
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "technician" || !user.technician) redirect("/dashboard");
  const extras = await getTechExtras(user.id);

  return (
    <div className="min-h-dvh">
      <AppHeader role={user.role} />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-8">
        <h1 className="text-2xl font-bold text-foreground sm:text-3xl">{t("แก้ไขโปรไฟล์ช่าง")}</h1>
        <p className="mt-1 text-muted-foreground">
          {user.firstName} {user.lastName}{" "}{t("· ข้อมูลนี้แสดงในพอร์ตโฟลิโอที่ลูกค้าเห็น")}
        </p>
        <div className="mt-6">
          <TechnicianExtras {...extras} />
        </div>
        <div className="mt-6">
          <ProfileEditForm initial={user.technician} />
        </div>
      </main>
    </div>
  );
}
