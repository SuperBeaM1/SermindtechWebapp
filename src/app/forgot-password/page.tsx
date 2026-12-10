import { redirect } from "next/navigation";
import { AuthShell } from "@/components/AuthShell";
import { ForgotPassword } from "@/components/ForgotPassword";
import { getCurrentUser } from "@/lib/auth";
import { getI18n } from "@/i18n/server";

// Session-dependent page: render per request.
export const instant = false;

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: `${t("ลืมรหัสผ่าน")} | SermindTech` };
}

export default async function ForgotPasswordPage() {
  if (await getCurrentUser()) redirect("/dashboard");
  return (
    <AuthShell>
      <ForgotPassword />
    </AuthShell>
  );
}
