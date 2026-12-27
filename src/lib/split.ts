// Money split rules (phase 3). No imports, so `node --test` can run the tests directly.
// The center's share comes from labor only; travel and parts go to the technician in full.
// The SQL function public.center_fee_rate() mirrors centerRate: keep the two in step.

export const CENTER_RATE_PROMO = 0.2;
export const CENTER_RATE = 0.3;

/** Promo rate while `now` is before the end of `promoUntil` (YYYY-MM-DD, Bangkok time). */
export function centerRate(now: number, promoUntil: string | null): number {
  if (!promoUntil || !/^\d{4}-\d{2}-\d{2}$/.test(promoUntil)) return CENTER_RATE;
  const end = Date.parse(`${promoUntil}T00:00:00+07:00`) + 86_400_000;
  return Number.isFinite(end) && now < end ? CENTER_RATE_PROMO : CENTER_RATE;
}

export const centerFee = (labor: number, rate: number) => Math.round(labor * rate);

/** What the customer pays in each transfer. `price` is the agreed total (labor + travel + parts). */
export function splitDue(o: { price: number; travelFee: number; partsTotal: number }) {
  const labor = o.price - o.travelFee - o.partsTotal;
  const depositLabor = Math.ceil(labor / 2);
  return { labor, depositLabor, deposit: depositLabor + o.travelFee + o.partsTotal, balance: labor - depositLabor };
}
