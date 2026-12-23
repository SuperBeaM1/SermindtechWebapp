import Link from "next/link";
import { redirect } from "next/navigation";
import { CheckCircle2, Circle } from "lucide-react";
import { AppHeader, StatusBadge } from "@/components/AppHeader";
import { VerifyForm } from "@/components/VerifyForm";
import { getCurrentUser } from "@/lib/auth";
import { timeAgo } from "@/lib/jobs";
import { listMyVerifications } from "@/lib/platform";
import { DOC_TYPES, VERIFY_STATUS } from "@/lib/platform-shared";
import { getTechSetup } from "@/lib/tech-extras";
import { getI18n } from "@/i18n/server";

// Session-dependent page: render per request.
export const instant = false;

export async function generateMetadata() {
  const { t } = await getI18n("app");
  return { title: `${t("ใบสมัครช่าง")} | SermindTech` };
}

const card = "rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6";

const STATE = {
  none: { label: "ยังไม่ส่งใบสมัคร", tone: "bg-slate-100 text-slate-800" },
  pending: { label: "รอพิจารณา", tone: VERIFY_STATUS.pending.tone },
  approved: { label: "ผ่านแล้ว", tone: VERIFY_STATUS.approved.tone },
  rejected: { label: "ไม่ผ่าน", tone: VERIFY_STATUS.rejected.tone },
} as const;

function Step({ done, title, children }: { done: boolean; title: string; children?: React.ReactNode }) {
  return (
    <li className="flex gap-3 py-4">
      {done ? <CheckCircle2 className="size-6 shrink-0 text-emerald-600" aria-hidden /> : <Circle className="size-6 shrink-0 text-muted-foreground" aria-hidden />}
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-foreground">{title}</p>
        {children}
      </div>
    </li>
  );
}

/** The technician's application: profile, photo + pin, then the ID document, with its status. */
export default async function ApplyPage() {
  const { t } = await getI18n("app");
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "technician") redirect("/dashboard");
  const [history, setup] = await Promise.all([listMyVerifications(user.id), getTechSetup(user.id)]);
  const latest = history[0];
  const pending = history.find((h) => h.status === "pending");
  const state: keyof typeof STATE = user.verifiedAt ? "approved" : pending ? "pending" : latest?.status === "rejected" ? "rejected" : "none";
  const extrasDone = setup.hasPhoto && setup.hasPin;
  const docDone = state === "approved" || state === "pending";

  return (
    <div className="min-h-dvh">
      <AppHeader role={user.role} />
      <main className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-8">
        <div>
          <h1 className="text-2xl font-bold text-foreground sm:text-3xl">{t("ใบสมัครช่าง")}</h1>
          <p className="mt-1 text-muted-foreground">{t("ทำให้ครบ 3 ขั้น แล้วทีมงานจะพิจารณาและแจ้งผลทางการแจ้งเตือน")}</p>
        </div>

        <section className={card} aria-labelledby="apply-status">
          <h2 id="apply-status" className="sr-only">{t("สถานะใบสมัคร")}</h2>
          <StatusBadge label={t(STATE[state].label)} tone={STATE[state].tone} />
          {state === "approved" && <p className="mt-3 text-foreground">{t("คุณเป็นช่างของ SermindTech แล้ว แอดมินจะมอบงานให้ตามทักษะและพื้นที่")}</p>}
          {state === "pending" && <p className="mt-3 text-foreground">{t("ทีมงานกำลังพิจารณาใบสมัครของคุณ")}</p>}
          {state === "rejected" && (
            <p className="mt-3 text-foreground">
              {t("หมายเหตุ:")} {latest?.note || t("กรุณาส่งเอกสารใหม่ที่ชัดเจน")}
            </p>
          )}
        </section>

        <section className={card} aria-labelledby="apply-steps">
          <h2 id="apply-steps" className="font-semibold text-foreground">{t("ขั้นตอนการสมัคร")}</h2>
          <ol className="divide-y divide-border">
            <Step done title={t("ข้อมูลโปรไฟล์")}>
              <Link href="/profile/edit" className="text-sm font-medium text-primary hover:underline">{t("แก้ไขโปรไฟล์")}</Link>
            </Step>
            <Step done={extrasDone} title={t("รูปโปรไฟล์และที่ตั้ง")}>
              {!extrasDone && (
                <Link href="/profile/edit" className="text-sm font-medium text-primary hover:underline">{t("ตั้งค่าตอนนี้")}</Link>
              )}
            </Step>
            <Step done={docDone} title={t("เอกสารยืนยันตัวตน")}>
              {!docDone &&
                (extrasDone ? (
                  <div className="mt-3">
                    <VerifyForm />
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">{t("ใส่รูปโปรไฟล์และปักหมุดที่ตั้งก่อน")}</p>
                ))}
            </Step>
          </ol>
        </section>

        {history.length > 0 && (
          <section className={card}>
            <h2 className="font-semibold text-foreground">{t("ประวัติคำขอ")}</h2>
            <ul className="mt-3 divide-y divide-border">
              {history.map((h) => {
                const st = VERIFY_STATUS[h.status];
                return (
                  <li key={h.id} className="flex flex-wrap items-start justify-between gap-2 py-3">
                    <div>
                      <p className="font-medium text-foreground">{t(DOC_TYPES[h.docType])}</p>
                      <p className="text-sm text-muted-foreground">
                        {h.fileName} · {timeAgo(h.createdAt, t)}
                      </p>
                      {h.note && <p className="mt-1 text-sm text-foreground">{t("หมายเหตุ:")}{" "}{h.note}</p>}
                    </div>
                    <StatusBadge label={t(st.label)} tone={st.tone} />
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </main>
    </div>
  );
}
