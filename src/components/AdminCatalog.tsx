"use client";

import { useState } from "react";
import { ActionButton } from "./ActionButton";
import { useT } from "@/i18n/client";
import { SERVICE_PRICE_MAX, SERVICE_PRICE_MIN } from "@/lib/dispatch";
import { CATALOG_NAME_MAX } from "@/lib/quote-math";

type Item = { id: string; category: string; name: string; price: number; active: boolean };

const input =
  "h-10 w-full rounded-lg border border-border bg-card px-3 text-sm focus:border-primary focus:outline-none focus:ring-4 focus:ring-violet-100";

/** Standard price list editor: one card per open category, inline edit, on/off and an add row. */
export function AdminCatalog({ items, categories }: { items: Item[]; categories: string[] }) {
  const { t } = useT();
  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">
        {t("ลูกค้าเห็นราคานี้ตอนแจ้งซ่อม งานที่สร้างไปแล้วใช้ราคาเดิม ไม่เปลี่ยนตาม")}
      </p>
      {categories.map((c) => (
        <section key={c} className="rounded-xl border border-border p-4">
          <h3 className="text-sm font-semibold text-foreground">{t(c)}</h3>
          <ul className="mt-3 divide-y divide-border">
            {items
              .filter((i) => i.category === c)
              .map((i) => (
                <Row key={i.id} item={i} />
              ))}
          </ul>
          <AddRow category={c} />
        </section>
      ))}
    </div>
  );
}

function Row({ item }: { item: Item }) {
  const { t } = useT();
  const [name, setName] = useState(item.name);
  const [price, setPrice] = useState(String(item.price));
  const changed = name.trim() !== item.name || Number(price) !== item.price;
  return (
    <li className={`grid items-end gap-2 py-3 sm:grid-cols-[1fr_8rem_auto_auto] ${item.active ? "" : "opacity-60"}`}>
      <label className="block text-sm">
        <span className="mb-1 block text-muted-foreground">{t("ชื่อบริการ")}</span>
        <input value={name} maxLength={CATALOG_NAME_MAX} onChange={(e) => setName(e.target.value)} className={input} />
      </label>
      <label className="block text-sm">
        <span className="mb-1 block text-muted-foreground">{t("ราคา (บาท)")}</span>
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
      <ActionButton
        url={`/api/admin/catalog/${item.id}`}
        method="PATCH"
        body={{ name, price: Number(price) }}
        label={t("บันทึก")}
        size="sm"
        disabled={!changed}
      />
      <ActionButton
        url={`/api/admin/catalog/${item.id}`}
        method="PATCH"
        body={{ active: !item.active }}
        label={item.active ? t("ปิดบริการ") : t("เปิดบริการ")}
        variant={item.active ? "danger" : "primary"}
        size="sm"
      />
    </li>
  );
}

function AddRow({ category }: { category: string }) {
  const { t } = useT();
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  return (
    <div className="mt-3 grid items-end gap-2 border-t border-dashed border-border pt-3 sm:grid-cols-[1fr_8rem_auto]">
      <label className="block text-sm">
        <span className="mb-1 block text-muted-foreground">{t("เพิ่มบริการ")}</span>
        <input value={name} maxLength={CATALOG_NAME_MAX} onChange={(e) => setName(e.target.value)} placeholder={t("เช่น ลง Windows")} className={input} />
      </label>
      <label className="block text-sm">
        <span className="mb-1 block text-muted-foreground">{t("ราคา (บาท)")}</span>
        <input type="number" inputMode="numeric" min={SERVICE_PRICE_MIN} max={SERVICE_PRICE_MAX} value={price} onChange={(e) => setPrice(e.target.value)} className={input} />
      </label>
      <ActionButton url="/api/admin/catalog" body={{ category, name, price: Number(price) }} label={t("เพิ่ม")} size="sm" disabled={!name.trim() || !price} />
    </div>
  );
}
