import "server-only";
import { supabase } from "./db";
import { tellAdmins } from "./platform";
import type { ConsultInput, ConsultStatus } from "./consult";

export type GuestConsult = ConsultInput & {
  id: string;
  status: ConsultStatus;
  createdAt: string;
  respondedAt: string | null;
};

/** One open consult per phone per 10 minutes: a double tap or a retry does not create a second card. */
const DUPLICATE_WINDOW_MS = 10 * 60_000;

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(`Supabase: ${res.error.message}`);
  return res.data;
}

export async function createConsult(input: ConsultInput): Promise<{ id: string; duplicate: boolean }> {
  const since = new Date(Date.now() - DUPLICATE_WINDOW_MS).toISOString();
  const dup = check(
    await supabase.from("guest_consults").select("id").eq("phone", input.phone).eq("status", "new").gte("created_at", since).limit(1),
  );
  if (dup?.length) return { id: dup[0].id as string, duplicate: true };
  const row = check(await supabase.from("guest_consults").insert(input).select("id").single());
  await tellAdmins("ลูกค้าขอปรึกษา (ยังไม่สมัคร)", `${input.category} · โทรกลับ ${input.phone}`, "/admin?tab=consults");
  return { id: row!.id as string, duplicate: false };
}

/** Open consults, oldest first so the longest wait is on top. */
export async function listOpenConsults(): Promise<GuestConsult[]> {
  const rows = check(
    await supabase
      .from("guest_consults")
      .select("id, name, phone, category, description, status, created_at, responded_at")
      .neq("status", "closed")
      .order("created_at", { ascending: true })
      .limit(100),
  );
  return (rows ?? []).map((r) => ({
    id: r.id,
    name: r.name,
    phone: r.phone,
    category: r.category,
    description: r.description,
    status: r.status as ConsultStatus,
    createdAt: r.created_at,
    respondedAt: r.responded_at,
  }));
}

/** Marks a consult contacted or closed. The first change stamps the response time. Returns false if not found. */
export async function updateConsult(id: string, status: "contacted" | "closed", adminId: string): Promise<boolean> {
  const cur = check(await supabase.from("guest_consults").select("responded_at").eq("id", id).maybeSingle());
  if (!cur) return false;
  const patch: Record<string, unknown> = { status, handled_by: adminId };
  if (!cur.responded_at) patch.responded_at = new Date().toISOString();
  check(await supabase.from("guest_consults").update(patch).eq("id", id));
  return true;
}
