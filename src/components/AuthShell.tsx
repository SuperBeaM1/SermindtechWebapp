import Link from "next/link";
import { ShieldCheck, Zap, Briefcase } from "lucide-react";
import { Logo } from "./Logo";

const points = [
  { icon: Zap, title: "เรียกช่างด่วน", text: "หาช่างใกล้คุณแบบเรียลไทม์" },
  { icon: ShieldCheck, title: "ปลอดภัยด้วยระบบพักเงินกลาง", text: "จ่ายช่างเมื่องานเสร็จเท่านั้น" },
  { icon: Briefcase, title: "ช่างรุ่นใหม่มีรายได้", text: "สะสมผลงานเป็นพอร์ตโฟลิโอ" },
];

export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col lg:flex-row">
      <aside className="ink-bg relative overflow-hidden px-4 py-6 text-white sm:px-8 lg:flex lg:w-[44%] lg:flex-col lg:justify-between lg:p-12">
        <Link href="/" className="relative z-10 inline-block rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-300">
          <Logo dark size={40} tagline />
        </Link>
        <div className="relative z-10 hidden lg:block">
          <h2 className="text-4xl font-bold leading-tight">
            ศูนย์รวมช่าง
            <br />
            <span className="brand-text">เซอมายเทค</span>
          </h2>
          <p className="mt-4 max-w-sm text-base leading-relaxed text-slate-300">
            บริการด้วยใจ ครบจบที่เดียว ตั้งแต่หาช่าง นัดงาน จนจ่ายเงินอย่างปลอดภัย
          </p>
          <ul className="mt-10 space-y-5">
            {points.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-4">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/10 ring-1 ring-white/15">
                  <Icon className="size-5 text-cyan-300" aria-hidden />
                </span>
                <span>
                  <span className="block font-semibold">{title}</span>
                  <span className="block text-sm text-slate-400">{text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative z-10 hidden gap-4 text-xs text-slate-500 lg:flex">
          <span>© SermindTech</span>
          <Link href="/terms" className="hover:text-slate-300">
            ข้อตกลงการใช้งาน
          </Link>
          <Link href="/privacy" className="hover:text-slate-300">
            นโยบายความเป็นส่วนตัว
          </Link>
        </p>
      </aside>
      <main className="flex flex-1 items-start justify-center px-4 py-8 sm:items-center sm:px-8 sm:py-12">
        <div className="w-full max-w-md">{children}</div>
      </main>
    </div>
  );
}
