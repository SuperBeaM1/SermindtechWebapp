import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Logo } from "@/components/Logo";
import { LEGAL_CONTACT_EMAIL, LEGAL_OPERATOR, TERMS_UPDATED_TH } from "@/lib/legal";

export function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="min-h-dvh">
      <header className="ink-bg text-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-4 sm:px-8">
          <Link href="/" aria-label="หน้าแรก SermindTech">
            <Logo dark />
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-8">
        <Link href="/" className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
          <ArrowLeft className="size-4" aria-hidden /> หน้าแรก
        </Link>
        <h1 className="mt-4 text-2xl font-bold text-foreground sm:text-3xl">{title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">ปรับปรุงล่าสุด {TERMS_UPDATED_TH}</p>
        <article className="legal mt-8 space-y-8 text-[15px] leading-7 text-foreground">{children}</article>
        <p className="mt-12 border-t border-border pt-6 text-sm text-muted-foreground">
          ผู้ให้บริการ: {LEGAL_OPERATOR}
          {LEGAL_CONTACT_EMAIL && (
            <>
              {" "}
              · ติดต่อ{" "}
              <a href={`mailto:${LEGAL_CONTACT_EMAIL}`} className="font-semibold text-primary hover:underline">
                {LEGAL_CONTACT_EMAIL}
              </a>
            </>
          )}
        </p>
        <nav aria-label="เอกสารทางกฎหมาย" className="mt-3 flex gap-4 text-sm">
          <Link href="/terms" className="font-semibold text-primary hover:underline">
            ข้อตกลงการใช้งาน
          </Link>
          <Link href="/privacy" className="font-semibold text-primary hover:underline">
            นโยบายความเป็นส่วนตัว
          </Link>
        </nav>
      </main>
    </div>
  );
}

export function Section({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={`s${n}`}>
      <h2 id={`s${n}`} className="text-lg font-semibold text-foreground">
        {n}. {title}
      </h2>
      <div className="mt-2 space-y-3 text-foreground/90 [&_li]:ml-5 [&_li]:list-disc [&_li]:pl-1 [&_ul]:space-y-1.5">
        {children}
      </div>
    </section>
  );
}
