import Image from "next/image";

export const SLOGAN = "บริการด้วยใจ ครบจบที่เดียว";

/** The glass gem mark (public/logo-mark.png, cut from the 2048px brand artwork). */
export function LogoMark({ size = 36, className = "" }: { size?: number; className?: string }) {
  return (
    <Image
      src="/logo-mark.png"
      alt=""
      width={size}
      height={size}
      priority
      className={`drop-shadow-[0_2px_6px_rgba(109,40,217,0.45)] ${className}`}
    />
  );
}

export function Logo({ size = 36, tagline = false }: { size?: number; tagline?: boolean | string }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark size={size} />
      <span className="flex flex-col leading-none">
        <span className="text-lg font-bold tracking-tight text-foreground">
          Sermind
          <span
            className="bg-clip-text text-transparent"
            style={{ backgroundImage: "linear-gradient(90deg,#0891b2 0%,#4f46e5 38%,#a21caf 72%,#ea580c 100%)" }}
          >
            Tech
          </span>
        </span>
        {tagline && (
          <span className="mt-1 text-[11px] font-medium tracking-wide text-muted-foreground">
            {typeof tagline === "string" ? tagline : SLOGAN}
          </span>
        )}
      </span>
    </span>
  );
}
