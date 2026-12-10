import { I18nProvider } from "@/i18n/client";
import { getI18n } from "@/i18n/server";

// Signed-in pages: the language comes from a cookie, so they render per request.
export const instant = false;

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { locale, messages } = await getI18n("app");
  return (
    <I18nProvider locale={locale} messages={messages}>
      {children}
    </I18nProvider>
  );
}
