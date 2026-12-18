import "server-only";
import { supabase } from "./db";
import { isId } from "./jobs-db";
import { catalogItemErrors } from "./quote-math";

export type CatalogItem = { id: string; category: string; name: string; price: number; active: boolean; sort: number };

const COLS = "id, category, name, price, active, sort";

/** Standard prices, ordered by category, sort, then name. */
export async function listCatalog(opts: { activeOnly?: boolean; category?: string } = {}): Promise<CatalogItem[]> {
  let q = supabase.from("service_catalog").select(COLS);
  if (opts.activeOnly) q = q.eq("active", true);
  if (opts.category) q = q.eq("category", opts.category);
  const { data, error } = await q.order("category").order("sort").order("name");
  if (error) throw new Error(`Supabase: ${error.message}`);
  return (data ?? []) as CatalogItem[];
}

export async function getCatalogItem(id: string): Promise<CatalogItem | null> {
  if (!isId(id)) return null;
  const { data, error } = await supabase.from("service_catalog").select(COLS).eq("id", id).maybeSingle();
  if (error) throw new Error(`Supabase: ${error.message}`);
  return (data as CatalogItem | null) ?? null;
}

export type CatalogResult = { ok: true; id: string } | { ok: false; error: string; status: number };

const DUPLICATE = { ok: false, error: "มีบริการชื่อนี้ในหมวดนี้แล้ว", status: 409 } as const;

export async function addCatalogItem(i: { category: string; name: string; price: number }): Promise<CatalogResult> {
  const err = catalogItemErrors(i);
  if (err) return { ok: false, error: err, status: 400 };
  const { data, error } = await supabase
    .from("service_catalog")
    .insert({ category: i.category, name: i.name.trim(), price: i.price })
    .select("id")
    .single();
  if (error?.code === "23505") return DUPLICATE;
  if (error) throw new Error(`Supabase: ${error.message}`);
  return { ok: true, id: data.id };
}

/** Changes any of name, price, active, sort. Unknown or bad values are refused. */
export async function updateCatalogItem(id: string, patch: Record<string, unknown>): Promise<CatalogResult> {
  const cur = await getCatalogItem(id);
  if (!cur) return { ok: false, error: "ไม่พบบริการนี้", status: 404 };
  const next = {
    name: typeof patch.name === "string" ? patch.name.trim() : cur.name,
    price: patch.price === undefined ? cur.price : Number(patch.price),
    active: typeof patch.active === "boolean" ? patch.active : cur.active,
    sort: Number.isInteger(patch.sort) ? (patch.sort as number) : cur.sort,
  };
  const err = catalogItemErrors({ category: cur.category, name: next.name, price: next.price });
  if (err) return { ok: false, error: err, status: 400 };
  const { error } = await supabase
    .from("service_catalog")
    .update({ ...next, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error?.code === "23505") return DUPLICATE;
  if (error) throw new Error(`Supabase: ${error.message}`);
  return { ok: true, id };
}
