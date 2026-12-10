import { Logo } from "./Logo";

const bar = "animate-pulse rounded-lg bg-muted";

/** Instant placeholder shown while a signed-in page renders on the server. */
export default function PageSkeleton() {
  return (
    <div className="min-h-dvh" aria-busy="true">
      <header className="ink-bg text-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-8">
          <Logo dark />
          <span className="size-11" />
        </div>
        <div className="mx-auto flex max-w-5xl gap-2 px-4 pb-3 sm:px-8">
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className="h-8 w-20 animate-pulse rounded-lg bg-white/10" />
          ))}
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-8">
        <span className="sr-only">Loading… / กำลังโหลด…</span>
        <div className={`${bar} h-8 w-48`} />
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className={`${bar} h-32 rounded-2xl`} />
          ))}
        </div>
      </main>
    </div>
  );
}
