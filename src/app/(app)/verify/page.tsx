import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { AppHeader, StatusBadge } from "@/components/AppHeader";
import { VerifiedBadge } from "@/components/VerifiedBadge";
import { VerifyForm } from "@/components/VerifyForm";
import { getCurrentUser } from "@/lib/auth";
import { timeAgo } from "@/lib/jobs";
import { listMyVerifications } from "@/lib/platform";
import { DOC_TYPES, VERIFY_STATUS } from "@/lib/platform-shared";
import { getI18n } from "@/i18n/server";

// Session-dependent page: render per request.
export const instant = false;

export async function generateMetadata() {
  const { t } = await getI18n("app");
  return { title: `${t("ยืนยันตัวตน")} | SermindTech` };
}

const card = "rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6";

export default async function VerifyPage() {
  const { t } = await getI18n("app");
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "technician") redirect("/dashboard");
  const history = await listMyVerifications(user.id);
  const pending = history.find((h) => h.status === "pending");

  return (
    <div className="min-h-dvh">
      <AppHeader role={user.role} />
      <main className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-8">
        <div>
          <h1 className="text-2xl font-bold text-foreground sm:text-3xl">{t("ยืนยันตัวตน")}</h1>
          <p className="mt-1 text-muted-foreground">
            {t("ช่างที่ยืนยันตัวตนแล้วจะได้ป้ายบนข้อเสนอและพอร์ตโฟลิโอ ลูกค้ามั่นใจเลือกมากขึ้น")}
          </p>
        </div>

        <section className={card}>
          {user.verifiedAt ? (
            <div className="flex items-center gap-3">
              <ShieldCheck className="size-8 text-sky-600" aria-hidden />
              <div>
                <VerifiedBadge size="md" />
                <p className="mt-1 text-sm text-muted-foreground">{t("ยืนยันเมื่อ")}{" "}{timeAgo(user.verifiedAt, t)}</p>
              </div>
            </div>
          ) : pending ? (
            <div>
              <StatusBadge label={t(VERIFY_STATUS.pending.label)} tone={VERIFY_STATUS.pending.tone} />
              <p className="mt-3 text-foreground">
                {t("ส่ง{doc}แล้ว ทีมงานจะตรวจสอบและแจ้งผลทางการแจ้งเตือน", { doc: t(DOC_TYPES[pending.docType]) })}
              </p>
            </div>
          ) : (
            <>
              <h2 className="mb-5 font-semibold text-foreground">{t("ส่งเอกสารยืนยันตัวตน")}</h2>
              <VerifyForm />
            </>
          )}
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
