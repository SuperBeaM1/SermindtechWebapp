import "server-only";
import { supabase } from "./db";
import { centerRate } from "./split";
import { connection } from "next/server";

const PROMO_KEY = "fee_promo_until";

/** Promo end date (YYYY-MM-DD, Bangkok), or null when none is set. */
export async function getPromoUntil(): Promise<string | null> {
  const r = await supabase.from("platform_settings").select("value").eq("key", PROMO_KEY).maybeSingle();
  if (r.error) {
    console.error("getPromoUntil failed", r.error.message);
    return null;
  }
  return (r.data?.value as string | undefined) ?? null;
}

/** Saves the promo end date; null removes it (normal rate from now on). */
export async function setPromoUntil(date: string | null) {
  const res = date
    ? await supabase.from("platform_settings").upsert({ key: PROMO_KEY, value: date, updated_at: new Date().toISOString() })
    : await supabase.from("platform_settings").delete().eq("key", PROMO_KEY);
  if (res.error) throw new Error(`Supabase: ${res.error.message}`);
}

/** The center's share of labor right now. The rate a job actually pays is locked when its deposit is paid. */
export async function currentCenterRate() {
  const promoUntil = await getPromoUntil();
  await connection(); // reads the clock: render per request, not at prerender
  return centerRate(Date.now(), promoUntil);
}
