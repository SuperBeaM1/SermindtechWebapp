import {
  AirVent, Braces, Brush, Car, CircuitBoard, Cog, Cpu, Droplets, Fan, Flame, Fuel, Gauge, Globe, Hammer, Laptop,
  Lightbulb, Monitor, MonitorSmartphone, Package, Palette, PaintRoller, Plug, Refrigerator, Ruler, Smartphone,
  Snowflake, Thermometer, WashingMachine, Wifi, Wrench, Zap, type LucideIcon,
} from "lucide-react";
import { SKILLS } from "@/lib/technician";
import { toneName } from "./tones";

type Art = {
  icon: LucideIcon;
  extras: LucideIcon[];
  wide?: boolean;
  note?: string;
};

// One illustrated tile per category: a main icon plus small related icons floating around it.
export const SKILL_ART: Record<(typeof SKILLS)[number], Art> = {
  ไฟฟ้า: { icon: Zap, extras: [Lightbulb, Plug] },
  ประปา: { icon: Droplets, extras: [Wrench, Gauge] },
  "แอร์ / เครื่องทำความเย็น": { icon: AirVent, extras: [Snowflake, Thermometer] },
  "ช่างไม้ / เฟอร์นิเจอร์": { icon: Hammer, extras: [Ruler, Cog] },
  "ทาสี / ปูกระเบื้อง": { icon: PaintRoller, extras: [Palette, Brush] },
  อิเล็กทรอนิกส์: { icon: CircuitBoard, extras: [Cpu, Zap] },
  "คอมพิวเตอร์ / IT": { icon: Laptop, extras: [Monitor, Wifi] },
  เครื่องใช้ไฟฟ้า: { icon: WashingMachine, extras: [Refrigerator, Fan] },
  ยานยนต์: { icon: Car, extras: [Gauge, Fuel] },
  "เชื่อม / โลหะ": { icon: Flame, extras: [Cog, Wrench] },
  "เขียนเว็บ / แอป": {
    icon: MonitorSmartphone,
    extras: [Braces, Globe, Smartphone],
    wide: true,
    note: "เว็บไซต์ แอปมือถือ และระบบหลังบ้าน",
  },
};


/** Small square picture of a job category, in the colour that category has on the home page. */
export function CategoryTile({ category, className = "" }: { category: string; className?: string }) {
  const i = (SKILLS as readonly string[]).indexOf(category);
  const art = i >= 0 ? SKILL_ART[SKILLS[i]] : null;
  const Icon = art?.icon ?? Package;
  const extras = art?.extras.slice(0, 2) ?? [];
  return (
    <div aria-hidden className={`cat-art cat-sm cat-${toneName(Math.max(i, 0))} size-[4.5rem] shrink-0 rounded-xl ring-1 ring-white ${className}`}>
      <span className="cat-main">
        <Icon className="size-5" />
      </span>
      {extras.map((E, n) => (
        <span key={n} className={`cat-mini cat-mini-${"ab"[n]}`}>
          <E className="size-3" />
        </span>
      ))}
    </div>
  );
}
