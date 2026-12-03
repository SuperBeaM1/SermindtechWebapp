import { redirect } from "next/navigation";
import { AuthShell } from "@/components/AuthShell";
import { AuthFlow } from "@/components/AuthFlow";
import { getCurrentUser } from "@/lib/auth";

// Session-dependent page: render per request.
export const instant = false;

export const metadata = { title: "สมัครสมาชิก | SermindTech" };

export default async function RegisterPage() {
  if (await getCurrentUser()) redirect("/dashboard");
  return (
    <AuthShell>
      <AuthFlow mode="register" />
    </AuthShell>
  );
}
