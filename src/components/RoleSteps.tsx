"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useRef, useState } from "react";

type Step = { title: string; text: string; href: string };
type Tab = { id: string; label: string; steps: Step[] };

/** Customer / technician step lists as tabs. Every panel is in the HTML; only the active one is shown. */
export function RoleSteps({ tabs, label, more }: { tabs: Tab[]; label: string; more: string }) {
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  function onKeyDown(e: React.KeyboardEvent, i: number) {
    const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const next = (to + tabs.length) % tabs.length;
    setActive(next);
    refs.current[next]?.focus();
  }

  return (
    <div className="mt-8">
      <div role="tablist" aria-label={label} className="inline-flex rounded-xl bg-muted p-1 ring-1 ring-border">
        {tabs.map((tab, i) => (
          <button
            key={tab.id}
            ref={(el) => {
              refs.current[i] = el;
            }}
            id={`role-tab-${tab.id}`}
            type="button"
            role="tab"
            aria-selected={i === active}
            aria-controls={`role-panel-${tab.id}`}
            tabIndex={i === active ? 0 : -1}
            onClick={() => setActive(i)}
            onKeyDown={(e) => onKeyDown(e, i)}
            className={`min-h-11 cursor-pointer rounded-lg px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-primary sm:px-5 ${
              i === active ? "btn-brand" : "text-muted-foreground hover:bg-white hover:text-primary"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {tabs.map((tab, i) => (
        <div
          key={tab.id}
          id={`role-panel-${tab.id}`}
          role="tabpanel"
          aria-labelledby={`role-tab-${tab.id}`}
          hidden={i !== active}
          tabIndex={0}
          className="mt-6 rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
        >
          <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {tab.steps.map((s, n) => (
              <li key={s.title}>
                <Link
                  href={s.href}
                  className="surface group flex h-full flex-col rounded-2xl p-5 transition-transform hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <span className="brand-gradient grid size-9 place-items-center rounded-xl text-base font-bold text-white shadow-sm">{n + 1}</span>
                  <h3 className="mt-4 font-semibold">{s.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{s.text}</p>
                  <span className="mt-auto inline-flex items-center gap-1 pt-4 text-sm font-semibold text-primary">
                    {more} <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </div>
      ))}
    </div>
  );
}
