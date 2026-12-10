import { cache } from "react";
import { NotificationMenu } from "./NotificationMenu";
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
  return <NotificationMenu count={n} label={n ? t("การแจ้งเตือน {n} รายการที่ยังไม่อ่าน", { n }) : t("การแจ้งเตือน")} />;
}
