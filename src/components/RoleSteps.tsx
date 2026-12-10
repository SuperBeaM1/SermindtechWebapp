"use client";

import { useRef, useState } from "react";

type Step = { title: string; text: string };
type Tab = { id: string; label: string; steps: Step[] };

/** Customer / technician step lists as tabs. Every panel is in the HTML; only the active one is shown. */
export function RoleSteps({ tabs, label }: { tabs: Tab[]; label: string }) {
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
      <div role="tablist" aria-label={label} className="inline-flex rounded-xl bg-white/10 p-1 ring-1 ring-white/15">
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
            className={`min-h-11 cursor-pointer rounded-lg px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-cyan-300 sm:px-5 ${
              i === active ? "bg-white text-ink shadow-sm" : "text-white/80 hover:bg-white/10 hover:text-white"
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
          className="mt-6 rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-300"
        >
          <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {tab.steps.map((s, n) => (
              <li key={s.title} className="rounded-2xl bg-white/[0.06] p-5 ring-1 ring-white/10">
                <span className="brand-gradient grid size-9 place-items-center rounded-xl text-base font-bold">{n + 1}</span>
                <h3 className="mt-4 font-semibold">{s.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-400">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      ))}
    </div>
  );
}
