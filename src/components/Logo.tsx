import Image from "next/image";

export function Logo({ dark = false, size = 36 }: { dark?: boolean; size?: number }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        className="grid place-items-center rounded-xl bg-white shadow-sm ring-1 ring-black/5"
        style={{ width: size, height: size }}
      >
        <Image src="/logo-mark.png" alt="" width={size - 8} height={size - 8} priority />
      </span>
      <span className={`text-lg font-bold tracking-tight ${dark ? "text-white" : "text-ink"}`}>
        Sermind<span className="text-orange-500">Tech</span>
      </span>
    </span>
  );
}
