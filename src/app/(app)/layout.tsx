import { I18nProvider } from "@/i18n/client";
import { getI18n } from "@/i18n/server";
import { prefetchUnread } from "@/components/NotificationBell";
import { getCurrentUser } from "@/lib/auth";

// Signed-in pages: the language comes from a cookie, so they render per request.
export const instant = false;

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  prefetchUnread(); // runs alongside the page's own user lookup
  const [{ locale, messages }, user] = await Promise.all([getI18n("app"), getCurrentUser()]);
  // Technicians (admins who are technicians too) get the dark technician theme on every signed-in page.
  const tech = user?.role === "technician";
  return (
    <I18nProvider locale={locale} messages={messages}>
      <div className={tech ? "theme-tech min-h-dvh bg-background text-foreground" : undefined}>{children}</div>
    </I18nProvider>
  );
}
