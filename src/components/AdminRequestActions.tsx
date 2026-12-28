"use client";

import { useState } from "react";
import { ActionButton } from "./ActionButton";
import { useT } from "@/i18n/client";
import { quoteBreakdown, SERVICE_PRICE_MAX, SERVICE_PRICE_MIN, TRAVEL_FREE_KM, ROAD_FACTOR } from "@/lib/dispatch";
import { PART_NAME_MAX, PART_PRICE_MAX, PART_QTY_MAX, PARTS_MAX_ROWS, partsErrors, quoteTotals, type PartRow } from "@/lib/quote-math";

type Candidate = { id: string; name: string; hasPin: boolean; km: number | null; rating: { avg: number; count: number } | null; hasPhoto: boolean };

const input =
  "h-10 w-full rounded-lg border border-border bg-card px-3 text-sm focus:border-primary focus:outline-none focus:ring-4 focus:ring-violet-100";

/** Decline form and "send price and technician" form for one dispatch request. */
export function AdminRequestActions({
  jobId,
  travel,
  candidates,
  catalog,
  services,
}: {
  jobId: string;
  travel: boolean;
  candidates: Candidate[];
  /** Standard-price service the customer picked, if any. */
  catalog: { id: string | null; name: string; price: number } | null;
  /** Active standard-price services of this job's category, so the admin can correct the customer's pick. */
  services: { id: string; name: string; price: number }[];
}) {
  const { t } = useT();
  const [source, setSource] = useState<"catalog" | "manual">(catalog ? "catalog" : "manual");
  // The customer's pick, kept even if that service was turned off since, plus the other active services.
  const options = catalog && !services.some((x) => x.id === catalog.id) ? [{ id: catalog.id ?? "", name: catalog.name, price: catalog.price }, ...services] : services;
  const [serviceId, setServiceId] = useState(catalog?.id ?? "");
  const service = options.find((x) => x.id === serviceId) ?? (catalog ? { id: catalog.id ?? "", name: catalog.name, price: catalog.price } : null);
  const [parts, setParts] = useState<{ name: string; qty: string; unitPrice: string }[]>([]);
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
  const useCatalog = source === "catalog" && service !== null;
  const q = quoteBreakdown({ servicePrice: useCatalog ? service.price : Number(price), travelKm: km === "" ? null : Number(km), travelApplies: travel });
  const partRows: PartRow[] = useCatalog ? [] : parts.map((p) => ({ name: p.name, qty: Number(p.qty), unitPrice: Number(p.unitPrice) }));
  const partsError = partsErrors(partRows);
  const totals = q.ok ? quoteTotals({ servicePrice: q.servicePrice, travelFee: q.travelFee, parts: partRows }) : null;
  const editPart = (i: number, k: "name" | "qty" | "unitPrice", v: string) => setParts((ps) => ps.map((p, j) => (j === i ? { ...p, [k]: v } : p)));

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
            {catalog && (
              <div role="radiogroup" aria-label={t("วิธีตั้งราคา")} className="flex flex-wrap gap-2 text-sm">
                {(["catalog", "manual"] as const).map((k) => (
                  <label
                    key={k}
                    className={`flex min-h-9 cursor-pointer items-center gap-2 rounded-lg border px-3 ${source === k ? "border-primary bg-card" : "border-border"}`}
                  >
                    <input type="radio" name={`source-${jobId}`} checked={source === k} onChange={() => setSource(k)} className="accent-primary" />
                    {k === "catalog" ? t("ราคากลาง") : t("กรอกเอง (งานยาก / ใช้อะไหล่)")}
                  </label>
                ))}
              </div>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              {useCatalog ? (
                <label className="block text-sm">
                  <span className="mb-1 block text-muted-foreground">
                    {t("บริการ")}
                    {serviceId !== (catalog?.id ?? "") && <span className="text-amber-700"> · {t("เปลี่ยนจากที่ลูกค้าเลือก")}</span>}
                  </span>
                  <select value={serviceId} onChange={(e) => setServiceId(e.target.value)} className={input}>
                    {options.map((x) => (
                      <option key={x.id} value={x.id}>
                        {t(x.name)} · {x.price.toLocaleString("th-TH")} {t("บาท")}
                      </option>
                    ))}
                  </select>
                </label>
              ) : (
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
              )}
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
            {!useCatalog && (
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">{t("อะไหล่ (ลูกค้าจ่ายรวมในมัดจำ ศูนย์เก็บไว้ซื้ออะไหล่และออกบิลในชื่อลูกค้า ไม่เข้ากระเป๋าช่าง)")}</p>
                {parts.map((p, i) => (
                  <div key={i} className="grid grid-cols-[1fr_4.5rem_6.5rem_auto] items-center gap-2">
                    <input aria-label={t("ชื่ออะไหล่")} placeholder={t("ชื่ออะไหล่")} maxLength={PART_NAME_MAX} value={p.name} onChange={(e) => editPart(i, "name", e.target.value)} className={input} />
                    <input aria-label={t("จำนวน")} type="number" inputMode="numeric" min={1} max={PART_QTY_MAX} value={p.qty} onChange={(e) => editPart(i, "qty", e.target.value)} className={input} />
                    <input aria-label={t("ราคาต่อชิ้น (บาท)")} placeholder={t("ราคา/ชิ้น")} type="number" inputMode="numeric" min={0} max={PART_PRICE_MAX} value={p.unitPrice} onChange={(e) => editPart(i, "unitPrice", e.target.value)} className={input} />
                    <button
                      type="button"
                      onClick={() => setParts((ps) => ps.filter((_, j) => j !== i))}
                      aria-label={t("ลบอะไหล่ {name}", { name: p.name })}
                      className="flex size-10 cursor-pointer items-center justify-center rounded-lg border border-border text-muted-foreground hover:bg-muted"
                    >
                      ×
                    </button>
                  </div>
                ))}
                {parts.length < PARTS_MAX_ROWS && (
                  <button
                    type="button"
                    onClick={() => setParts((ps) => [...ps, { name: "", qty: "1", unitPrice: "" }])}
                    className="h-9 cursor-pointer rounded-lg border border-dashed border-border px-3 text-sm text-foreground hover:bg-muted"
                  >
                    + {t("เพิ่มอะไหล่")}
                  </button>
                )}
              </div>
            )}
            <p className="text-sm text-muted-foreground">
              {!q.ok
                ? t(q.error)
                : partsError
                  ? t(partsError)
                  : t("ค่าบริการ {s} + ค่าเดินทาง {f} + อะไหล่ {p} = รวม {total} บาท", {
                      s: q.servicePrice.toLocaleString("th-TH"),
                      f: q.travelFee.toLocaleString("th-TH"),
                      p: (totals?.partsTotal ?? 0).toLocaleString("th-TH"),
                      total: (totals?.total ?? 0).toLocaleString("th-TH"),
                    })}
              {travel && <span className="block text-xs">{t("ฟรี {n} กม. แรก ระยะประมาณตามถนน (เส้นตรง × {f}) ตรวจกับช่างแล้วแก้ได้", { n: TRAVEL_FREE_KM, f: ROAD_FACTOR })}</span>}
            </p>
            <ActionButton
              url={`/api/admin/requests/${jobId}/quote`}
              body={{ technicianId: techId, servicePrice: Number(price), travelKm: km === "" ? null : Number(km), source: useCatalog ? "catalog" : "manual", parts: partRows, ...(useCatalog && serviceId ? { catalogServiceId: serviceId } : {}) }}
              label={t("ส่งราคาให้ลูกค้า")}
              size="sm"
              disabled={!totals || !!partsError}
              confirmText={totals ? t("ส่งราคารวม {total} บาท และมอบงานให้ {name}?", { total: totals.total.toLocaleString("th-TH"), name: tech?.name ?? "" }) : undefined}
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
