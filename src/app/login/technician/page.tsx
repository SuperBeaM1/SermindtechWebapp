import { redirect } from "next/navigation";
import { AuthShell } from "@/components/AuthShell";
import { LoginForm } from "@/components/LoginForm";
import { getCurrentUser } from "@/lib/auth";
import { getI18n } from "@/i18n/server";

// Session-dependent page: render per request.
export const instant = false;

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: `${t("เข้าสู่ระบบสำหรับช่าง")} | SermindTech` };
}

export default async function TechnicianLoginPage() {
  if (await getCurrentUser()) redirect("/dashboard");
  return (
    <AuthShell variant="technician">
      <LoginForm variant="technician" />
    </AuthShell>
  );
}
