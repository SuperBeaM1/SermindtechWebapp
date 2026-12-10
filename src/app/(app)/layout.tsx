import { I18nProvider } from "@/i18n/client";
import { getI18n } from "@/i18n/server";
import { prefetchUnread } from "@/components/NotificationBell";

// Signed-in pages: the language comes from a cookie, so they render per request.
export const instant = false;

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  prefetchUnread(); // runs alongside the page's own user lookup
  const { locale, messages } = await getI18n("app");
  return (
    <I18nProvider locale={locale} messages={messages}>
      {children}
    </I18nProvider>
  );
}
