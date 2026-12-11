import type { ReactNode } from "react";
import { Check, Star, User } from "lucide-react";

// Small pieces shared by the topic pictures and the home page hero. They read --art-shadow from a cat-* tone class.

export const pane =
  "bg-white/95 ring-1 ring-white shadow-[0_16px_30px_-16px_var(--art-shadow)]";

export const Line = ({
  w = "w-full",
  dark = false,
}: {
  w?: string;
  dark?: boolean;
}) => (
  <span
    className={`block h-2 rounded-full ${dark ? "bg-slate-300" : "bg-slate-200"} ${w}`}
  />
);

export function Avatar({
  from,
  to,
  className = "size-8",
}: {
  from: string;
  to: string;
  className?: string;
}) {
  return (
    <span
      className={`grid shrink-0 place-items-center rounded-full bg-gradient-to-br ${from} ${to} text-white ${className}`}
    >
      <User className="size-1/2" aria-hidden />
    </span>
  );
}

export const Stars = ({
  n = 5,
  className = "size-3",
}: {
  n?: number;
  className?: string;
}) => (
  <span className="flex gap-0.5 text-amber-400">
    {Array.from({ length: n }, (_, i) => (
      <Star key={i} className={`${className} fill-current`} aria-hidden />
    ))}
  </span>
);

export const Coin = ({
  className = "",
  size = "size-8 text-sm",
}: {
  className?: string;
  size?: string;
}) => (
  <span
    className={`grid place-items-center rounded-full bg-gradient-to-br from-amber-200 via-amber-400 to-orange-500 font-bold text-white shadow-[0_8px_14px_-6px_rgb(234_88_12/0.7)] ring-2 ring-white ${size} ${className}`}
  >
    ฿
  </span>
);

export const Badge = ({
  icon: Icon,
  className = "",
  size = "size-9",
}: {
  icon: typeof Check;
  className?: string;
  size?: string;
}) => (
  <span
    className={`brand-gradient grid place-items-center rounded-full text-white shadow-[0_10px_18px_-8px_var(--art-shadow)] ring-2 ring-white ${size} ${className}`}
  >
    <Icon className="size-1/2" aria-hidden />
  </span>
);

export const Pill = ({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) => (
  <span
    className={`rounded-full px-2.5 py-1 text-xs font-bold tabular-nums ring-1 ring-white ${pane} ${className}`}
  >
    {children}
  </span>
);

const QR = Array.from({ length: 121 }, (_, i) => {
  const r = Math.floor(i / 11);
  const c = i % 11;
  const rl = r > 7 ? r - 8 : r;
  const cl = c > 7 ? c - 8 : c;
  if ((r < 3 || r > 7) && (c < 3 || c > 7) && !(r > 7 && c > 7))
    return rl === 1 && cl === 1 ? 0 : 1;
  if (
    (r === 3 || r === 7 || c === 3 || c === 7) &&
    (r < 4 || c < 4 || r > 6 || c > 6) &&
    !(r > 6 && c > 6)
  )
    return 0;
  return (r * 7 + c * 13 + r * c) % 5 < 2 ? 1 : 0;
});

export const QrCard = ({ className = "" }: { className?: string }) => (
  <div
    className={`grid w-[6.4rem] grid-cols-11 gap-px rounded-xl bg-white p-2 ${pane} ${className}`}
  >
    {QR.map((on, i) => (
      <span
        key={i}
        className={`aspect-square rounded-[1px] ${on ? "bg-slate-800" : "bg-transparent"}`}
      />
    ))}
  </div>
);

export function Phone({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`absolute rounded-[1.6rem] bg-white p-2 ring-4 ring-white/70 shadow-[0_22px_40px_-18px_var(--art-shadow)] ${className}`}
    >
      <span className="mx-auto mb-2 block h-1.5 w-10 rounded-full bg-slate-200" />
      {children}
    </div>
  );
}
