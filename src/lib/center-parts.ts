import "server-only";
import { supabase } from "./db";
import { isId, notify } from "./platform";
import type { PartRow } from "./quote-math";

// Parts money the center holds: it buys the parts and gets the bill in the customer's name.
export const CENTER_NOTE_MAX = 200;

export type HeldParts = {
  id: string;
  jobId: string;
  jobTitle: string;
  customer: string;
  phone: string;
  amount: number;
  parts: PartRow[];
  createdAt: string;
};

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(`Supabase: ${res.error.message}`);
  return res.data;
}

/** Parts paid by customers that the center has not bought yet, oldest first. */
export async function adminHeldParts(): Promise<HeldParts[]> {
  const pays =
    check(
      await supabase
        .from("payments")
        .select("id, job_id, customer_id, amount, created_at")
        .eq("to_center", true)
        .eq("status", "held")
        .order("created_at", { ascending: true })
        .limit(200),
    ) ?? [];
  if (!pays.length) return [];
  const jobIds = pays.map((p) => p.job_id);
  const [jobs, users, offers] = await Promise.all([
    supabase.from("jobs").select("id, title").in("id", jobIds),
    supabase.from("app_users").select("id, first_name, last_name, phone").in("id", [...new Set(pays.map((p) => p.customer_id))]),
    supabase.from("job_offers").select("job_id, parts").in("job_id", jobIds).eq("status", "accepted"),
  ]);
  const title = new Map((check(jobs) ?? []).map((j) => [j.id, j.title as string]));
  const user = new Map((check(users) ?? []).map((u) => [u.id, u]));
  const parts = new Map((check(offers) ?? []).map((o) => [o.job_id, (o.parts ?? []) as PartRow[]]));
  return pays.map((p) => {
    const u = user.get(p.customer_id);
    return {
      id: p.id,
      jobId: p.job_id,
      jobTitle: title.get(p.job_id) ?? "",
      customer: u ? `${u.first_name} ${u.last_name}` : "",
      phone: u?.phone ?? "",
      amount: p.amount,
      parts: parts.get(p.job_id) ?? [],
      createdAt: p.created_at,
    };
  });
}

/** Admin bought the parts. Returns an error message, or null when done. */
export async function markPartsBought(paymentId: string, note: string): Promise<string | null> {
  if (!isId(paymentId)) return "ไม่พบรายการนี้";
  const clean = note.trim().slice(0, CENTER_NOTE_MAX);
  const row = check(
    await supabase
      .from("payments")
      .update({ status: "released", released_at: new Date().toISOString(), center_note: clean || null })
      .eq("id", paymentId)
      .eq("to_center", true)
      .eq("status", "held")
      .select("job_id, customer_id")
      .maybeSingle(),
  );
  if (!row) return "รายการนี้จัดการไปแล้ว หรือถูกคืนเงินแล้ว";
  await notify(row.customer_id, "ศูนย์สั่งซื้ออะไหล่ให้แล้ว", "บิลอะไหล่ออกในชื่อของคุณ", `/jobs/${row.job_id}`, { kind: "payments" });
  return null;
}
