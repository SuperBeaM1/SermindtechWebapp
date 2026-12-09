import Link from "next/link";
import { ShieldCheck, Zap, ClipboardList, GraduationCap, ArrowRight } from "lucide-react";
import { Logo, SLOGAN } from "@/components/Logo";
import { SignedInRedirect } from "@/components/SignedInRedirect";

const features = [
  { icon: Zap, title: "โหมดเรียกด่วน", text: "เจอช่างใกล้คุณที่สุดแบบเรียลไทม์ พร้อมเข้างานตรงเวลานัด" },
  { icon: ClipboardList, title: "โหมดประกาศงาน", text: "ลงงานโครงการระยะยาว แล้วเลือกช่างที่ใช่จากผู้สมัครได้ด้วยตัวเอง" },
  { icon: ShieldCheck, title: "ระบบพักเงินกลาง", text: "เงินของคุณถูกพักไว้อย่างปลอดภัย โอนให้ช่างเมื่อคุณยืนยันว่างานเสร็จเท่านั้น" },
  { icon: GraduationCap, title: "ช่างรุ่นใหม่ผ่านการคัดกรอง", text: "ยืนยันตัวตนด้วยบัตรนักศึกษาหรือบัตรวิศวกร พร้อมผลงานและรีวิวจริงให้ดูก่อนจ้าง" },
];

// Static landing page; SignedInRedirect sends signed-in visitors to /dashboard.
export default function Home() {
  return (
    <div className="ink-bg flex min-h-dvh flex-col text-white">
      <SignedInRedirect />
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-5 sm:px-8">
        <Logo dark size={40} />
        <Link
          href="/login"
          className="inline-flex min-h-11 items-center rounded-xl px-4 text-sm font-semibold text-white ring-1 ring-white/25 transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-cyan-300"
        >
          เข้าสู่ระบบ
        </Link>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-4 py-12 sm:px-8">
        <p className="text-sm font-semibold tracking-wide text-cyan-300">{SLOGAN}</p>
        <h1 className="mt-3 max-w-3xl text-4xl font-bold leading-tight sm:text-6xl">
          ศูนย์รวมช่าง <span className="brand-text">เซอมายเทค</span>
        </h1>
        <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate-300">
          เชื่อมคุณกับช่างรุ่นใหม่คุณภาพ ทั้งนักเรียน นักศึกษา และวิศวกรจบใหม่ที่ผ่านการยืนยันตัวตน
          เรียกได้ไว ดูแลด้วยใจ ปลอดภัยด้วยระบบพักเงินกลาง และจ่ายเมื่องานเสร็จจริงเท่านั้น
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/register"
            className="brand-gradient inline-flex h-12 items-center justify-center gap-2 rounded-xl px-6 font-semibold text-white shadow-lg shadow-violet-900/40 transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
          >
            สมัครสมาชิกฟรี <ArrowRight className="size-5" aria-hidden />
          </Link>
          <Link
            href="/login"
            className="inline-flex h-12 items-center justify-center rounded-xl bg-white/10 px-6 font-semibold text-white ring-1 ring-white/20 transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-cyan-300"
          >
            ฉันมีบัญชีแล้ว
          </Link>
        </div>

        <ul className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {features.map(({ icon: Icon, title, text }) => (
            <li key={title} className="rounded-2xl bg-white/[0.06] p-5 ring-1 ring-white/10 backdrop-blur">
              <Icon className="size-6 text-cyan-300" aria-hidden />
              <h2 className="mt-3 font-semibold">{title}</h2>
              <p className="mt-1 text-sm leading-relaxed text-slate-400">{text}</p>
            </li>
          ))}
        </ul>
      </main>
      <footer className="mx-auto flex w-full max-w-6xl flex-wrap gap-x-6 gap-y-2 px-4 pb-10 text-sm text-slate-400 sm:px-8">
        <span>© SermindTech</span>
        <Link href="/terms" className="hover:text-white focus-visible:outline-2 focus-visible:outline-cyan-300">
          ข้อตกลงการใช้งาน
        </Link>
        <Link href="/privacy" className="hover:text-white focus-visible:outline-2 focus-visible:outline-cyan-300">
          นโยบายความเป็นส่วนตัว
        </Link>
      </footer>
    </div>
  );
}
