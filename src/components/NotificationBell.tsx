import Link from "next/link";
import { cache } from "react";
import { Bell } from "lucide-react";
import { getSessionUserId } from "@/lib/auth";
import { unreadCount } from "@/lib/platform";
import { getI18n } from "@/i18n/server";

/** One count query per request, shared by the early start below and the bell itself. */
const unreadFor = cache((userId: string) => unreadCount(userId));

/**
 * Starts the unread count from the session cookie while the page is still loading the user,
 * so the bell does not wait one more database round trip. Only the count is fetched; the bell
 * is shown after getCurrentUser() passes. Call without awaiting.
 */
export function prefetchUnread() {
  getSessionUserId().then((id) => (id ? unreadFor(id) : null)).catch(() => {});
}

export async function NotificationBell({ userId }: { userId: string }) {
  const { t } = await getI18n("app");
  const n = await unreadFor(userId);
  return (
    <Link
      href="/notifications"
      aria-label={n ? t("การแจ้งเตือน {n} รายการที่ยังไม่อ่าน", { n }) : t("การแจ้งเตือน")}
      className="relative grid size-11 place-items-center rounded-xl text-slate-200 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-cyan-300"
    >
      <Bell className="size-5" aria-hidden />
      {n > 0 && (
        <span className="absolute right-1.5 top-1.5 grid min-w-5 place-items-center rounded-full bg-orange-500 px-1 text-[11px] font-bold leading-5 text-white tabular-nums">
          {n > 99 ? "99+" : n}
        </span>
      )}
    </Link>
  );
}
