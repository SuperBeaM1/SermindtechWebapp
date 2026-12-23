import { redirect } from "next/navigation";
import { AuthShell } from "@/components/AuthShell";
import { AuthFlow } from "@/components/AuthFlow";
import { getCurrentUser } from "@/lib/auth";
import { getI18n } from "@/i18n/server";

// Session-dependent page: render per request.
export const instant = false;

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: `${t("สมัครเป็นช่าง")} | SermindTech` };
}

export default async function JoinPage() {
  if (await getCurrentUser()) redirect("/dashboard");
  return (
    <AuthShell>
      <AuthFlow initialRole="technician" />
    </AuthShell>
  );
}
