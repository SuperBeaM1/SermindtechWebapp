"use client";

import Link from "next/link";
import { useRefresh } from "@/lib/use-refresh";
import { useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { TechnicianFields } from "./TechnicianFields";
import { validateProfile, type ProfileErrors, type TechnicianProfile } from "@/lib/technician";
import { useT } from "@/i18n/client";

const card = "rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6";

export function ProfileEditForm({ initial }: { initial: TechnicianProfile }) {
  const { t, tm } = useT();
  const [refreshing, refresh] = useRefresh();
  const [profile, setProfile] = useState(initial);
  const [errors, setErrors] = useState<ProfileErrors>({});
  const [sending, setBusy] = useState(false);
  const busy = sending || refreshing;
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const onChange = (p: TechnicianProfile) => {
    setProfile(p);
    setMsg(null);
    if (Object.keys(errors).length) setErrors({});
  };

  return (
    <form
      noValidate
      className="space-y-6"
      onSubmit={async (e) => {
        e.preventDefault();
        const errs = validateProfile(profile);
        setErrors(errs);
        if (Object.keys(errs).length) {
          setMsg({ ok: false, text: "กรอกข้อมูลให้ครบก่อนบันทึก" });
          document.querySelector<HTMLElement>("[aria-invalid='true']")?.focus();
          return;
        }
        setBusy(true);
        const res = await fetch("/api/profile", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(profile),
        }).catch(() => null);
        const data = await res?.json().catch(() => ({}));
        setBusy(false);
        if (!res?.ok) {
          if (data?.profileErrors) setErrors(data.profileErrors);
          return setMsg({ ok: false, text: data?.error ?? "บันทึกไม่สำเร็จ ลองอีกครั้ง" });
        }
        setMsg({ ok: true, text: "บันทึกโปรไฟล์แล้ว" });
        refresh();
      }}
    >
      <section className={card} aria-labelledby="sec-edu">
        <h2 id="sec-edu" className="mb-5 font-semibold text-foreground">
          {t("ข้อมูลส่วนตัวและการศึกษา")}
        </h2>
        <TechnicianFields step={2} value={profile} onChange={onChange} errors={errors} />
      </section>

      <section className={card} aria-labelledby="sec-skill">
        <h2 id="sec-skill" className="mb-5 font-semibold text-foreground">
          {t("ทักษะ ประสบการณ์ และใบรับรอง")}
        </h2>
        <TechnicianFields step={3} value={profile} onChange={onChange} errors={errors} />
      </section>

      <div className="sticky bottom-0 -mx-4 border-t border-border bg-background/95 px-4 py-4 backdrop-blur sm:mx-0 sm:rounded-2xl sm:border">
        {msg && (
          <p
            role={msg.ok ? "status" : "alert"}
            className={`mb-3 flex items-center gap-2 text-sm ${msg.ok ? "text-emerald-700" : "text-destructive"}`}
          >
            {msg.ok && <CheckCircle2 className="size-4" aria-hidden />}
            {tm(msg.text)}
          </p>
        )}
        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            disabled={busy}
            className="inline-flex h-12 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary px-6 font-semibold text-on-primary transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60 sm:flex-none"
          >
            {busy && <Loader2 className="size-5 animate-spin" aria-hidden />}
            {t("บันทึกโปรไฟล์")}
          </button>
          <Link
            href="/technicians/me"
            className="inline-flex h-12 items-center justify-center rounded-xl border border-border bg-card px-5 font-semibold text-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-primary"
          >
            {t("ดูหน้าที่ลูกค้าเห็น")}
          </Link>
        </div>
      </div>
    </form>
  );
}
