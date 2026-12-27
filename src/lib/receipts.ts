import "server-only";
import { supabase } from "./db";
import { isId } from "./jobs-db";
import { isReceiptNo, type PartRow } from "./quote-math";

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(`Supabase: ${res.error.message}`);
  return res.data;
}
type Person = { first_name: string; last_name: string } | null;
const name = (u: Person) => (u ? `${u.first_name} ${u.last_name}` : "-");

export type ReceiptDoc = {
  receiptNo: string;
  jobId: string;
  jobTitle: string;
  paidAt: string;
  customerName: string;
  technicianName: string;
  method: "slip" | "simulated";
  transRef: string | null;
  /** Null when the payment predates quotes: show one line "ค่าบริการ" = amount. */
  servicePrice: number | null;
  travelKm: number | null;
  travelFee: number;
  parts: PartRow[];
  amount: number;
  quoteNo: string | null;
  /** Which transfer this receipt is for. Deposit and balance list only that transfer's share of the labor. */
  transfer: "full" | "deposit" | "balance";
  /** Full labor of the job, shown on deposit and balance receipts for context. */
  laborTotal: number | null;
  status: "paid" | "refunded";
  refundedAt: string | null;
  /** True when an admin opens a receipt that is not their own. */
  adminView: boolean;
};

/** The receipt of a paid job, for its customer or an admin; null for anyone else. */
export async function getReceiptDoc(jobId: string, receiptNo: string, viewer: { id: string; admin: boolean }): Promise<ReceiptDoc | null> {
  if (!isId(jobId) || !isReceiptNo(receiptNo)) return null;
  const p = check(
    await supabase
      .from("payments")
      .select(
        `receipt_no, amount, status, created_at, refunded_at, customer_id, transfer,
         quote:job_quotes(quote_no, service_price, travel_km, travel_fee, parts),
         technician:app_users!payments_technician_id_fkey(first_name, last_name),
         customer:app_users!payments_customer_id_fkey(first_name, last_name),
         job:jobs!inner(id, title)`,
      )
      .eq("job_id", jobId)
      .eq("receipt_no", receiptNo)
      .maybeSingle(),
  );
  if (!p || (viewer.id !== p.customer_id && !viewer.admin)) return null;
  const slip = check(
    await supabase
      .from("payment_slips")
      .select("trans_ref, paid_at")
      .eq("job_id", jobId)
      .eq("transfer", p.transfer)
      // pending_review too: an admin approval pays first, then marks the slip verified.
      .in("status", ["verified", "pending_review"])
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  );
  const q = p.quote as unknown as { quote_no: string; service_price: number; travel_km: number | null; travel_fee: number; parts: PartRow[] | null } | null;
  const job = p.job as unknown as { id: string; title: string };
  const transfer = p.transfer as ReceiptDoc["transfer"];
  // A deposit transfer also carries a parts row (no receipt number of its own).
  const partsRow =
    transfer === "deposit"
      ? check(await supabase.from("payments").select("amount").eq("job_id", jobId).eq("transfer", "deposit").eq("kind", "parts").maybeSingle())
      : null;
  const laborTotal = q ? q.service_price : null;
  const travel = q ? q.travel_fee : 0;
  return {
    receiptNo: p.receipt_no as string,
    jobId: job.id,
    jobTitle: job.title,
    paidAt: p.created_at,
    customerName: name(p.customer as unknown as Person),
    technicianName: name(p.technician as unknown as Person),
    method: slip ? "slip" : "simulated",
    transRef: slip?.trans_ref ?? null,
    // Deposit row = labor half + travel; balance row = labor rest.
    servicePrice: !q ? null : transfer === "deposit" ? p.amount - travel : transfer === "balance" ? p.amount : q.service_price,
    travelKm: q && q.travel_km !== null && transfer !== "balance" ? Number(q.travel_km) : null,
    travelFee: transfer === "balance" ? 0 : travel,
    parts: transfer === "balance" ? [] : (q?.parts ?? []),
    amount: p.amount + (partsRow?.amount ?? 0),
    quoteNo: q?.quote_no ?? null,
    transfer,
    laborTotal,
    status: p.status === "refunded" ? "refunded" : "paid",
    refundedAt: p.refunded_at,
    adminView: viewer.id !== p.customer_id,
  };
}
