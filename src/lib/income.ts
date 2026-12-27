// Monthly income for a technician's tax filing. Pure: the page passes released payment rows in.
const BKK_MS = 7 * 3_600_000;

export type IncomeRow = { jobId: string; kind: string; amount: number; fee: number; releasedAt: string };
export type IncomeMonth = { month: string; jobs: number; service: number; parts: number; fee: number; net: number };

/** "YYYY-MM" of an instant in Bangkok time. */
export function monthKey(iso: string): string {
  return new Date(Date.parse(iso) + BKK_MS).toISOString().slice(0, 7);
}

/** UTC instants for 1 Jan of `year` and of the next year, Bangkok time. */
export function yearBounds(year: number): { from: string; to: string } {
  const at = (y: number) => new Date(Date.UTC(y, 0, 1) - BKK_MS).toISOString();
  return { from: at(year), to: at(year + 1) };
}

/** Released money per month, newest first. Service = labor and travel; parts are passed through at cost. */
export function monthlyIncome(rows: IncomeRow[]): IncomeMonth[] {
  const months = new Map<string, IncomeMonth & { ids: Set<string> }>();
  for (const r of rows) {
    const key = monthKey(r.releasedAt);
    const m = months.get(key) ?? { month: key, jobs: 0, service: 0, parts: 0, fee: 0, net: 0, ids: new Set<string>() };
    if (r.kind === "parts") m.parts += r.amount;
    else m.service += r.amount;
    m.fee += r.fee;
    m.net += r.amount - r.fee;
    m.ids.add(r.jobId);
    months.set(key, m);
  }
  return [...months.values()]
    .sort((a, b) => b.month.localeCompare(a.month))
    .map(({ ids, ...m }) => ({ ...m, jobs: ids.size }));
}
