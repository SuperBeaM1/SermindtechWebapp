"use client";

import { useState } from "react";
import { ActionButton } from "./ActionButton";
import { useT } from "@/i18n/client";
import { quoteBreakdown, SERVICE_PRICE_MAX, SERVICE_PRICE_MIN, TRAVEL_FREE_KM } from "@/lib/dispatch";

type Candidate = { id: string; name: string; hasPin: boolean; km: number | null; rating: { avg: number; count: number } | null; hasPhoto: boolean };

const input =
  "h-10 w-full rounded-lg border border-border bg-card px-3 text-sm focus:border-primary focus:outline-none focus:ring-4 focus:ring-violet-100";

/** Decline form and "send price and technician" form for one dispatch request. */
export function AdminRequestActions({ jobId, travel, candidates }: { jobId: string; travel: boolean; candidates: Candidate[] }) {
  const { t } = useT();
  const [techId, setTechId] = useState(candidates[0]?.id ?? "");
  const tech = candidates.find((c) => c.id === techId);
  const [price, setPrice] = useState("");
  const [km, setKm] = useState(tech?.km?.toString() ?? "");
  const [reason, setReason] = useState("");

  const pick = (id: string) => {
    setTechId(id);
    const c = candidates.find((x) => x.id === id);
    setKm(c?.km?.toString() ?? "");
  };
  const q = quoteBreakdown({ servicePrice: Number(price), travelKm: km === "" ? null : Number(km), travelApplies: travel });

  return (
    <div className="mt-4 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
      <div className="rounded-xl border border-violet-200 bg-violet-50/50 p-4">
        <h3 className="text-sm font-semibold text-foreground">{t("ส่งราคาและช่าง")}</h3>
        {candidates.length === 0 ? (
          <p className="mt-2 text-sm text-destructive">{t("ยังไม่มีช่างที่ยืนยันตัวตนแล้วและรับงานประเภทนี้")}</p>
        ) : (
          <div className="mt-3 space-y-3">
            <label className="block text-sm">
              <span className="mb-1 block text-muted-foreground">{t("ช่าง")}</span>
              <select value={techId} onChange={(e) => pick(e.target.value)} className={input}>
                {candidates.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                    {" · "}
                    {c.km !== null ? `${c.km} ${t("กม.")}` : c.hasPin ? t("งานไม่มีหมุด") : t("ช่างไม่มีหมุด")}
                    {c.rating ? ` · ★${c.rating.avg.toFixed(1)} (${c.rating.count})` : ""}
                    {c.hasPhoto ? "" : ` · ${t("ไม่มีรูป")}`}
                  </option>
                ))}
              </select>
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-sm">
                <span className="mb-1 block text-muted-foreground">{t("ค่าบริการ (บาท)")}</span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={SERVICE_PRICE_MIN}
                  max={SERVICE_PRICE_MAX}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className={input}
                />
              </label>
              {travel && (
                <label className="block text-sm">
                  <span className="mb-1 block text-muted-foreground">
                    {t("ระยะทาง (กม.)")}{" "}
                    {tech?.km !== null && tech?.km !== undefined && Number(km) !== tech.km && (
                      <span className="text-amber-700">· {t("แก้จากที่ระบบคำนวณ {n} กม.", { n: tech.km })}</span>
                    )}
                  </span>
                  <input type="number" inputMode="decimal" min={0} step={0.1} value={km} onChange={(e) => setKm(e.target.value)} className={input} />
                </label>
              )}
            </div>
            <p className="text-sm text-muted-foreground">
              {q.ok
                ? t("ค่าบริการ {s} + ค่าเดินทาง {f} = รวม {total} บาท", {
                    s: q.servicePrice.toLocaleString("th-TH"),
                    f: q.travelFee.toLocaleString("th-TH"),
                    total: q.total.toLocaleString("th-TH"),
                  })
                : t(q.error)}
              {travel && <span className="block text-xs">{t("ฟรี {n} กม. แรก ระยะเป็นเส้นตรง ตรวจกับช่างแล้วแก้ได้", { n: TRAVEL_FREE_KM })}</span>}
            </p>
            <ActionButton
              url={`/api/admin/requests/${jobId}/quote`}
              body={{ technicianId: techId, servicePrice: Number(price), travelKm: km === "" ? null : Number(km) }}
              label={t("ส่งราคาให้ลูกค้า")}
              size="sm"
              confirmText={q.ok ? t("ส่งราคารวม {total} บาท และมอบงานให้ {name}?", { total: q.total.toLocaleString("th-TH"), name: tech?.name ?? "" }) : undefined}
            />
          </div>
        )}
      </div>
      <div className="rounded-xl border border-border p-4">
        <h3 className="text-sm font-semibold text-foreground">{t("ไม่รับงาน")}</h3>
        <label htmlFor={`decline-${jobId}`} className="sr-only">
          {t("เหตุผลที่ไม่รับ (ลูกค้าเห็น)")}
        </label>
        <textarea
          id={`decline-${jobId}`}
          rows={3}
          maxLength={500}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder={t("เหตุผลที่ไม่รับ (ลูกค้าเห็น)")}
          className="mt-2 w-full rounded-lg border border-border bg-card px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-4 focus:ring-violet-100"
        />
        <div className="mt-2">
          <ActionButton
            url={`/api/admin/requests/${jobId}/decline`}
            body={{ reason }}
            label={t("ไม่รับงานนี้")}
            variant="danger"
            size="sm"
            confirmText={t("ไม่รับคำขอนี้? ลูกค้าจะได้รับแจ้งพร้อมเหตุผล")}
          />
        </div>
      </div>
    </div>
  );
}
