import Link from "next/link";
import { redirect } from "next/navigation";
import { Bell } from "lucide-react";
import { AppHeader } from "@/components/AppHeader";
import { EmptyState } from "@/components/JobCard";
import { MarkNotificationsRead } from "@/components/MarkNotificationsRead";
import { getCurrentUser, preload } from "@/lib/auth";
import { timeAgo } from "@/lib/jobs";
import { listNotifications } from "@/lib/platform";
import { getI18n } from "@/i18n/server";

// Session-dependent page: render per request.
export const instant = false;

export async function generateMetadata() {
  const { t } = await getI18n("app");
  return { title: `${t("การแจ้งเตือน")} | SermindTech` };
}

export default async function NotificationsPage() {
  const { t, tm } = await getI18n("app");
  const data = preload(listNotifications);
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const items = (await data)!;
  const hasUnread = items.some((n) => !n.readAt);

  return (
    <div className="min-h-dvh">
      <AppHeader role={user.role} />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-8">
        <h1 className="text-2xl font-bold text-foreground sm:text-3xl">{t("การแจ้งเตือน")}</h1>
        <MarkNotificationsRead hasUnread={hasUnread} />
        {items.length === 0 ? (
          <div className="mt-6">
            <EmptyState title={t("ยังไม่มีการแจ้งเตือน")} text={t("ข้อเสนอใหม่ การได้รับเลือก แชท และการชำระเงินจะแจ้งที่นี่")} />
          </div>
        ) : (
          <ul className="mt-6 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
            {items.map((n) => {
              const body = (
                <div className="flex gap-3 px-5 py-4">
                  <span
                    className={`mt-1 grid size-8 shrink-0 place-items-center rounded-full ${n.readAt ? "bg-muted text-muted-foreground" : "bg-violet-100 text-primary"}`}
                  >
                    <Bell className="size-4" aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className={`text-foreground ${n.readAt ? "" : "font-semibold"}`}>
                      {tm(n.title)}
                      {!n.readAt && <span className="sr-only">{t("(ยังไม่อ่าน)")}</span>}
                    </p>
                    {n.body && <p className="mt-0.5 truncate text-sm text-muted-foreground">{tm(n.body)}</p>}
                    <p className="mt-1 text-xs text-muted-foreground">{timeAgo(n.createdAt, t)}</p>
                  </div>
                  {!n.readAt && <span className="mt-2 size-2.5 shrink-0 rounded-full bg-orange-500" aria-hidden />}
                </div>
              );
              return (
                <li key={n.id}>
                  {n.href ? (
                    <Link href={n.href} className="block transition-colors hover:bg-muted/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary">
                      {body}
                    </Link>
                  ) : (
                    body
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </div>
  );
}
