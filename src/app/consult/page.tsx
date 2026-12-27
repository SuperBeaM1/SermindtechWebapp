import { redirect } from "next/navigation";
import { PublicFooter, PublicHeader } from "@/components/PublicChrome";
import { ConsultForm } from "@/components/ConsultForm";
import { getCurrentUser } from "@/lib/auth";
import { getI18n } from "@/i18n/server";
import { I18nProvider } from "@/i18n/client";

// Session-dependent page: render per request.
export const instant = false;

export async function generateMetadata() {
  const { t } = await getI18n();
  return {
    title: `${t("ปรึกษาอาการฟรี")} | SermindTech`,
    description: t("เล่าอาการและฝากเบอร์ไว้ แอดมินโทรกลับ แจ้งราคาก่อนจ่ายทุกครั้ง ไม่ต้องสมัครสมาชิก"),
  };
}

export default async function ConsultPage() {
  // Signed-in customers get the full request form (photos, pin, chat history).
  const user = await getCurrentUser();
  if (user) redirect(user.role === "customer" ? "/jobs/new" : "/dashboard");
  const { locale, messages, t } = await getI18n();
  return (
    <div className="aurora-bg flex min-h-dvh flex-col text-foreground">
      <PublicHeader t={t} locale={locale} />
      <main className="mx-auto w-full max-w-xl flex-1 px-4 py-10 sm:px-8 sm:py-14">
        <h1 className="text-3xl font-bold leading-tight sm:text-4xl">{t("ปรึกษาอาการฟรี")}</h1>
        <p className="mt-3 text-muted-foreground">{t("เล่าอาการและฝากเบอร์ไว้ แอดมินโทรกลับ แจ้งราคาก่อนจ่ายทุกครั้ง ไม่ต้องสมัครสมาชิก")}</p>
        <div className="surface mt-8 rounded-2xl p-5 sm:p-6">
          <I18nProvider locale={locale} messages={messages}>
            <ConsultForm />
          </I18nProvider>
        </div>
      </main>
      <PublicFooter t={t} />
    </div>
  );
}
