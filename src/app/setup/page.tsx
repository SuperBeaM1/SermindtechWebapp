import { redirect } from "next/navigation";
import { AuthShell } from "@/components/AuthShell";
import { FirstPasswordForm } from "@/components/FirstPasswordForm";
import { getCurrentUser } from "@/lib/auth";
import { getI18n } from "@/i18n/server";

// Session-dependent page: render per request.
export const instant = false;

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: `${t("ตั้งรหัสผ่านครั้งแรก")} | SermindTech`, robots: { index: false } };
}

export default async function SetupPage() {
  if (await getCurrentUser()) redirect("/dashboard");
  return (
    <AuthShell>
      <FirstPasswordForm />
    </AuthShell>
  );
}
