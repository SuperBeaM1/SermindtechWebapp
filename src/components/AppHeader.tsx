import Link from "next/link";
import { Suspense } from "react";
import { Bell } from "lucide-react";
import { AccountLink } from "./AccountLink";
import { LanguageMenu } from "./LanguageMenu";
import { Logo } from "./Logo";
import { LogoutButton } from "./LogoutButton";
import { NotificationBell } from "./NotificationBell";
import { getCurrentUser, isAdmin } from "@/lib/auth";
import type { Role } from "@/lib/db";
import { getI18n } from "@/i18n/server";
import { DISPATCH_MODE } from "@/lib/dispatch";

const NAV: Record<Role, { href: string; label: string }[]> = {
  customer: [
    { href: "/dashboard", label: "หน้าหลัก" },
    { href: "/jobs", label: "งานของฉัน" },
    { href: "/jobs/new", label: DISPATCH_MODE ? "แจ้งซ่อม" : "สร้างงาน" },
    { href: "/account", label: "บัญชีของฉัน" },
  ],
  technician: [
    { href: "/dashboard", label: "หน้าหลัก" },
    ...(DISPATCH_MODE
      ? [{ href: "/board?tab=mine", label: "งานของฉัน" }]
      : [
          { href: "/board", label: "เรดาร์รับงาน" },
          { href: "/board?tab=mine", label: "ข้อเสนอของฉัน" },
        ]),
    { href: "/technicians/me", label: "พอร์ตโฟลิโอ" },
    { href: "/wallet", label: "กระเป๋าเงิน" },
    { href: "/apply", label: "ใบสมัครช่าง" },
    { href: "/account", label: "บัญชีของฉัน" },
  ],
};

export async function AppHeader({ role }: { role: Role }) {
  const [user, { t, locale }] = await Promise.all([getCurrentUser(), getI18n("app")]);
  const nav = isAdmin(user) ? [...NAV[role], { href: "/admin", label: "แอดมิน" }] : NAV[role];
  return (
    <header className="app-header topline text-foreground">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-8">
        <Link href="/dashboard" className="rounded-lg focus-visible:outline-2 focus-visible:outline-primary">
          <Logo />
        </Link>
        <div className="flex items-center gap-1">
          {user && (
            <Suspense fallback={<span className="grid size-11 place-items-center text-muted-foreground"><Bell className="size-5" aria-hidden /></span>}>
              <NotificationBell userId={user.id} />
            </Suspense>
          )}
          {user && <AccountLink label={t("บัญชีของฉัน")} />}
          <LanguageMenu current={locale} />
          <LogoutButton />
        </div>
      </div>
      <nav aria-label={t("เมนูหลัก")} className="mx-auto max-w-5xl overflow-x-auto px-2 sm:px-6">
        <ul className="flex gap-1 pb-2">
          {nav.map((n) => (
            <li key={n.href}>
              <Link
                href={n.href}
                className="inline-flex min-h-11 items-center whitespace-nowrap rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-violet-50 hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
              >
                {t(n.label)}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}

export function StatusBadge({ label, tone }: { label: string; tone: string }) {
  return <span className={`inline-flex shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${tone}`}>{label}</span>;
}
