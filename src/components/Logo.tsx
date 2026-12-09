export const SLOGAN = "บริการด้วยใจ ครบจบที่เดียว";

// Icosahedron seen face-on: outer hexagon (T top, U* upper, L* lower, Bt bottom) and the front triangle A-B-C.
const P = {
  T: [32, 3], UL: [7, 17.5], UR: [57, 17.5], LL: [7, 46.5], LR: [57, 46.5], Bt: [32, 61],
  A: [32, 19], B: [18, 43], C: [46, 43],
} as const;
type V = keyof typeof P;
// Facets with a light/shade amount: positive lightens (faces toward the light, top-left), negative darkens.
const FACETS: [V, V, V, number][] = [
  ["T", "UL", "A", 0.38],
  ["T", "UR", "A", 0.22],
  ["UL", "A", "B", 0.16],
  ["UR", "A", "C", -0.02],
  ["UL", "LL", "B", 0.04],
  ["UR", "LR", "C", -0.24],
  ["LL", "Bt", "B", -0.14],
  ["LR", "Bt", "C", -0.34],
  ["B", "C", "Bt", -0.18],
  ["A", "B", "C", 0.1],
];
const pts = (vs: V[]) => vs.map((v) => P[v].join(",")).join(" ");

/** The faceted gem mark, drawn in SVG so it stays sharp at any size. */
export function LogoMark({ size = 36, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden>
      <defs>
        <linearGradient id="smt-gem" x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#22d3ee" />
          <stop offset="0.3" stopColor="#6366f1" />
          <stop offset="0.58" stopColor="#c026d3" />
          <stop offset="0.9" stopColor="#f97316" />
        </linearGradient>
        <filter id="smt-glow" x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="0" dy="2.5" stdDeviation="2.5" floodColor="#6d28d9" floodOpacity="0.45" />
        </filter>
      </defs>
      <g filter="url(#smt-glow)">
        <polygon points={pts(["T", "UR", "LR", "Bt", "LL", "UL"])} fill="url(#smt-gem)" />
        {FACETS.map(([a, b, c, shade]) => (
          <polygon
            key={a + b + c}
            points={pts([a, b, c])}
            fill={shade > 0 ? "#fff" : "#0b1026"}
            fillOpacity={Math.abs(shade) * 0.65}
            stroke="#fff"
            strokeOpacity="0.55"
            strokeWidth="0.9"
            strokeLinejoin="round"
          />
        ))}
        {/* Specular highlight on the top edge */}
        <polyline points={pts(["UL", "T", "UR"])} fill="none" stroke="#fff" strokeOpacity="0.9" strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round" />
      </g>
    </svg>
  );
}

export function Logo({ dark = false, size = 36, tagline = false }: { dark?: boolean; size?: number; tagline?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark size={size} />
      <span className="flex flex-col leading-none">
        <span className={`text-lg font-bold tracking-tight ${dark ? "text-white" : "text-ink"}`}>
          Sermind<span className="text-orange-500">Tech</span>
        </span>
        {tagline && (
          <span className={`mt-1 text-[11px] font-medium tracking-wide ${dark ? "text-cyan-200/80" : "text-slate-500"}`}>
            {SLOGAN}
          </span>
        )}
      </span>
    </span>
  );
}
