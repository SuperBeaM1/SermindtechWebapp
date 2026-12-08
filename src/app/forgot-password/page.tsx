import { redirect } from "next/navigation";
import { AuthShell } from "@/components/AuthShell";
import { ForgotPassword } from "@/components/ForgotPassword";
import { getCurrentUser } from "@/lib/auth";

// Session-dependent page: render per request.
export const instant = false;

export const metadata = { title: "ลืมรหัสผ่าน | SermindTech" };

export default async function ForgotPasswordPage() {
  if (await getCurrentUser()) redirect("/dashboard");
  return (
    <AuthShell>
      <ForgotPassword />
    </AuthShell>
  );
}
