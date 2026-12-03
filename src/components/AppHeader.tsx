import Link from "next/link";
import { Logo } from "./Logo";
import { LogoutButton } from "./LogoutButton";
import type { Role } from "@/lib/db";

const NAV: Record<Role, { href: string; label: string }[]> = {
  customer: [
    { href: "/dashboard", label: "หน้าหลัก" },
    { href: "/jobs", label: "งานของฉัน" },
    { href: "/jobs/new", label: "สร้างงาน" },
  ],
  technician: [
    { href: "/dashboard", label: "หน้าหลัก" },
    { href: "/board", label: "เรดาร์รับงาน" },
    { href: "/board?tab=mine", label: "ข้อเสนอของฉัน" },
    { href: "/technicians/me", label: "พอร์ตโฟลิโอ" },
  ],
};

export function AppHeader({ role }: { role: Role }) {
  return (
    <header className="ink-bg text-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-8">
        <Link href="/dashboard" className="rounded-lg focus-visible:outline-2 focus-visible:outline-cyan-300">
          <Logo dark />
        </Link>
        <LogoutButton />
      </div>
      <nav aria-label="เมนูหลัก" className="mx-auto max-w-5xl overflow-x-auto px-2 sm:px-6">
        <ul className="flex gap-1 pb-2">
          {NAV[role].map((n) => (
            <li key={n.href}>
              <Link
                href={n.href}
                className="inline-flex min-h-11 items-center whitespace-nowrap rounded-lg px-3 text-sm font-medium text-slate-300 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-cyan-300"
              >
                {n.label}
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
