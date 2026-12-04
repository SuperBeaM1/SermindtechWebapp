"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";
import { Loader2 } from "lucide-react";

type Tab = { key: string; label: string; href: string };

/**
 * Tabs that switch by search param on the same page. The clicked tab lights up at once and the
 * old content dims with a spinner until the server sends the new tab, so clicks never feel dead.
 */
export function TabbedSection({
  tabs,
  current,
  label,
  className = "mt-5",
  children,
}: {
  tabs: Tab[];
  current: string;
  label: string;
  className?: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [active, setActive] = useOptimistic(current);

  return (
    <>
      <nav aria-label={label} className={`${className} flex flex-wrap gap-2`}>
        {tabs.map((t) => {
          const on = t.key === active;
          return (
            <Link
              key={t.key}
              href={t.href}
              aria-current={on ? "page" : undefined}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
                e.preventDefault();
                if (t.key === active) return;
                start(() => {
                  setActive(t.key);
                  router.push(t.href);
                });
              }}
              className={`inline-flex min-h-11 items-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-primary ${
                on ? "bg-primary text-on-primary" : "text-muted-foreground hover:bg-muted"
              }`}
            >
              {t.label}
              {on && pending && <Loader2 className="size-3.5 animate-spin" aria-hidden />}
            </Link>
          );
        })}
      </nav>
      <div aria-busy={pending} className={`transition-opacity ${pending ? "pointer-events-none opacity-50" : ""}`}>
        {children}
      </div>
    </>
  );
}
