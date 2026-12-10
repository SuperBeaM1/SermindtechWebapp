"use client";

import Link from "next/link";
import { useRefresh } from "@/lib/use-refresh";
import { useState } from "react";
import { FileUp, Loader2 } from "lucide-react";
import { Field, badCls, okCls } from "./TechnicianFields";
import { DOC_TYPES, type DocType } from "@/lib/platform-shared";
import { MAX_UPLOAD_BYTES, UPLOAD_TYPES } from "@/lib/technician";
import { useT } from "@/i18n/client";

export function VerifyForm() {
  const { t, tm } = useT();
  const [refreshing, refresh] = useRefresh();
  const [docType, setDocType] = useState<DocType | "">("");
  const [file, setFile] = useState<{ id: string; name: string } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [sending, setBusy] = useState(false);
  const busy = sending || refreshing;
  const [err, setErr] = useState<{ field?: string; msg: string } | null>(null);

  async function upload(f: File) {
    if (!UPLOAD_TYPES.includes(f.type)) return setErr({ field: "file", msg: "รองรับ JPG, PNG, WEBP หรือ PDF" });
    if (f.size > MAX_UPLOAD_BYTES) return setErr({ field: "file", msg: "ไฟล์ใหญ่เกิน 5 MB" });
    setUploading(true);
    setErr(null);
    const fd = new FormData();
    fd.append("file", f);
    const res = await fetch("/api/uploads", { method: "POST", body: fd }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    setUploading(false);
    if (!res?.ok) return setErr({ field: "file", msg: data?.error ?? "อัปโหลดไม่สำเร็จ" });
    setFile({ id: data.id, name: data.name });
  }

  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!docType) return setErr({ field: "docType", msg: "เลือกประเภทเอกสาร" });
        if (!file) return setErr({ field: "file", msg: "แนบไฟล์เอกสารก่อนส่ง" });
        setBusy(true);
        const res = await fetch("/api/verification", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ docType, uploadId: file.id }),
        }).catch(() => null);
        const data = await res?.json().catch(() => ({}));
        setBusy(false);
        if (!res?.ok) return setErr({ field: data?.field, msg: data?.error ?? "ส่งไม่สำเร็จ" });
        refresh();
      }}
    >
      <Field id="docType" label={t("ประเภทเอกสาร")} error={err?.field === "docType" ? err.msg : undefined}>
        <select
          id="docType"
          value={docType}
          onChange={(e) => {
            setDocType(e.target.value as DocType);
            setErr(null);
          }}
          aria-invalid={err?.field === "docType"}
          className={`h-12 w-full rounded-xl border bg-card px-4 text-base text-foreground focus:outline-none focus:ring-4 ${err?.field === "docType" ? badCls : okCls}`}
        >
          <option value="">{t("เลือกเอกสาร")}</option>
          {Object.entries(DOC_TYPES).map(([k, label]) => (
            <option key={k} value={k}>
              {t(label)}
            </option>
          ))}
        </select>
      </Field>

      <Field
        id="file"
        label={t("ไฟล์เอกสาร")}
        hint={t("ถ่ายให้เห็นชื่อและรูปชัดเจน ปิดเลขบัตรบางส่วนได้ (JPG, PNG, PDF ≤ 5 MB)")}
        error={err?.field === "file" ? err.msg : undefined}
      >
        <label
          className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-dashed px-4 py-3 text-sm transition-colors hover:bg-muted ${err?.field === "file" ? "border-destructive" : "border-border"}`}
        >
          {uploading ? <Loader2 className="size-5 animate-spin text-primary" aria-hidden /> : <FileUp className="size-5 text-primary" aria-hidden />}
          <span className="truncate text-foreground">{uploading ? t("กำลังอัปโหลด…") : (file?.name ?? t("เลือกไฟล์"))}</span>
          <input
            id="file"
            type="file"
            accept={UPLOAD_TYPES.join(",")}
            className="sr-only"
            disabled={uploading}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) upload(f);
              e.target.value = "";
            }}
          />
        </label>
        <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900">
          {t("ถ้าใช้บัตรประชาชน กรุณาปิดบังศาสนาและหมู่โลหิตก่อนถ่าย เป็นข้อมูลอ่อนไหวที่เราไม่ต้องการ")} ·{" "}
          <Link href="/privacy" target="_blank" className="font-semibold underline">
            {t("นโยบายความเป็นส่วนตัว")}
          </Link>
        </p>
      </Field>

      {err && !err.field && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-destructive">
          {tm(err.msg)}
        </p>
      )}
      <button
        type="submit"
        disabled={busy || uploading}
        className="inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary px-6 font-semibold text-on-primary transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60 sm:w-auto"
      >
        {busy && <Loader2 className="size-5 animate-spin" aria-hidden />}
        {t("ส่งให้ตรวจสอบ")}
      </button>
    </form>
  );
}
