import "server-only";
import { type IncomeRow, yearBounds } from "./income";
import { supabase } from "./db";
import { pushLineNotification } from "./line";
import { type NotifyKind } from "./notify-kinds";
import { type BankCode, type DocType } from "./platform-shared";
import { splitDue } from "./split";
import { ageFrom } from "./technician";

function check<T>(res: { data: T; error: { message: string; code?: string } | null }): T {
  if (res.error) throw new Error(`Supabase: ${res.error.message}`);
  return res.data;
}
export const isId = (id: string) => /^[0-9a-f-]{36}$/i.test(id);

/* ---------------- Notifications ---------------- */

export type Notification = { id: string; title: string; body: string; href: string; readAt: string | null; createdAt: string };

/** Best effort: a failed notification never breaks the action that triggered it. */
export async function notify(
  userId: string,
  title: string,
  body = "",
  href = "",
  opts?: { dedupeUnread?: boolean; kind?: NotifyKind },
) {
  try {
    if (opts?.dedupeUnread && href) {
      const dup = await supabase
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId)
        .eq("href", href)
        .eq("title", title)
        .is("read_at", null);
      if ((dup.count ?? 0) > 0) return;
    }
    await supabase.from("notifications").insert({ user_id: userId, title: title.slice(0, 120), body: body.slice(0, 300), href });
    await pushLineNotification(userId, title.slice(0, 120), body.slice(0, 300), href, opts?.kind ?? "jobs");
  } catch (e) {
    console.error("notify failed", e);
  }
}

export async function unreadCount(userId: string) {
  const r = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .is("read_at", null);
  return r.count ?? 0;
}

export async function listNotifications(userId: string, limit = 50): Promise<Notification[]> {
  const rows = check(
    await supabase
      .from("notifications")
      .select("id, title, body, href, read_at, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(limit),
  );
  return (rows ?? []).map((n) => ({ id: n.id, title: n.title, body: n.body, href: n.href, readAt: n.read_at, createdAt: n.created_at }));
}

export async function markAllRead(userId: string) {
  check(await supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("user_id", userId).is("read_at", null));
}

/** Marks one of the user's own notifications read (the id must belong to them). */
export async function markRead(userId: string, id: string) {
  if (!isId(id)) return;
  check(await supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("user_id", userId).eq("id", id).is("read_at", null));
}

/* ---------------- Verification ---------------- */

export type VerificationRequest = {
  id: string;
  docType: DocType;
  status: "pending" | "approved" | "rejected";
  note: string;
  createdAt: string;
  reviewedAt: string | null;
  fileName: string;
};

export async function listMyVerifications(userId: string): Promise<VerificationRequest[]> {
  const rows = check(
    await supabase
      .from("verification_requests")
      .select("id, doc_type, status, note, created_at, reviewed_at, uploads(name)")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(10),
  );
  return (rows ?? []).map((r) => ({
    id: r.id,
    docType: r.doc_type as DocType,
    status: r.status as VerificationRequest["status"],
    note: r.note,
    createdAt: r.created_at,
    reviewedAt: r.reviewed_at,
    fileName: (r.uploads as unknown as { name: string } | null)?.name ?? "",
  }));
}

export class PlatformError extends Error {}

export async function submitVerification(userId: string, uploadId: string, docType: DocType) {
  if (!isId(uploadId)) throw new PlatformError("ไฟล์ไม่ถูกต้อง อัปโหลดใหม่อีกครั้ง");
  const prof = check(
    await supabase.from("technician_profiles").select("photo_path, base_lat, base_lng").eq("user_id", userId).maybeSingle(),
  );
  if (!prof?.photo_path) throw new PlatformError("ใส่รูปโปรไฟล์ก่อนส่งใบสมัคร");
  if (prof.base_lat == null || prof.base_lng == null) throw new PlatformError("ปักหมุดที่ตั้งก่อนส่งใบสมัคร");
  const claimed = check(
    await supabase.from("uploads").update({ owner_id: userId }).eq("id", uploadId).is("owner_id", null).select("id"),
  );
  if (!claimed?.length) throw new PlatformError("ไฟล์ไม่ถูกต้อง อัปโหลดใหม่อีกครั้ง");
  const res = await supabase.from("verification_requests").insert({ user_id: userId, upload_id: uploadId, doc_type: docType });
  if (res.error?.code === "23505") throw new PlatformError("มีคำขอที่รอตรวจสอบอยู่แล้ว");
  check(res);
  await tellAdmins("มีใบสมัครช่างใหม่", "เปิดแท็บผู้สมัครช่างเพื่อพิจารณา", "/admin?tab=verify");
}

/* ---------------- Payments & wallet ---------------- */

export type Transfer = "full" | "deposit" | "balance";
export type Payment = {
  id: string;
  amount: number;
  fee: number;
  status: "held" | "released" | "refunded";
  transfer: Transfer;
  kind: "labor" | "parts";
  /** Parts money the center keeps to buy the parts; never the technician's. */
  toCenter: boolean;
  createdAt: string;
  releasedAt: string | null;
  receiptNo: string | null;
};

/** Every payment row of a job, oldest first (old jobs: one 'full' row; new: deposit [+ parts] [+ balance]). */
export async function getPayments(jobId: string): Promise<Payment[]> {
  if (!isId(jobId)) return [];
  const rows = check(
    await supabase
      .from("payments")
      .select("id, amount, fee, status, transfer, kind, to_center, created_at, released_at, receipt_no")
      .eq("job_id", jobId)
      .order("created_at", { ascending: true }),
  );
  return (rows ?? []).map((r) => ({
    id: r.id,
    amount: r.amount,
    fee: r.fee,
    status: r.status as Payment["status"],
    transfer: r.transfer as Transfer,
    kind: r.kind as Payment["kind"],
    toCenter: !!r.to_center,
    createdAt: r.created_at,
    releasedAt: r.released_at,
    receiptNo: r.receipt_no,
  }));
}

/** What the customer owes next. */
export function payStage(pays: Payment[]): "deposit" | "balance" | "paid" {
  if (!pays.length) return "deposit";
  return pays.some((p) => p.transfer === "full" || p.transfer === "balance") ? "paid" : "balance";
}

/** Amount of the next transfer for the accepted offer, or null when nothing is due. */
export async function nextDue(jobId: string, technicianId: string) {
  const stage = payStage(await getPayments(jobId));
  if (stage === "paid") return null;
  const offer = check(
    await supabase
      .from("job_offers")
      .select("price, travel_fee, parts_total")
      .eq("job_id", jobId)
      .eq("technician_id", technicianId)
      .eq("status", "accepted")
      .maybeSingle(),
  );
  if (!offer) return null;
  const s = splitDue({ price: offer.price, travelFee: offer.travel_fee ?? 0, partsTotal: offer.parts_total ?? 0 });
  return { stage, amount: stage === "deposit" ? s.deposit : s.balance };
}

/** Records the customer's next transfer (deposit, then balance) into escrow. Returns the receipt number. */
export async function payNext(jobId: string, customerId: string): Promise<{ receiptNo: string; transfer: "deposit" | "balance" }> {
  if (!isId(jobId)) throw new PlatformError("ไม่พบงานนี้");
  const job = check(
    await supabase
      .from("jobs")
      .select("customer_id, status, assigned_technician_id, title")
      .eq("id", jobId)
      .maybeSingle(),
  );
  if (!job || job.customer_id !== customerId) throw new PlatformError("ไม่พบงานนี้");
  if (job.status !== "assigned" || !job.assigned_technician_id) throw new PlatformError("ชำระเงินได้หลังเลือกช่างแล้วเท่านั้น");
  const stage = payStage(await getPayments(jobId));
  if (stage === "paid") throw new PlatformError("งานนี้ชำระเงินครบแล้ว");
  const paid = await supabase.rpc(stage === "deposit" ? "pay_deposit" : "pay_balance", { p_job_id: jobId, p_customer_id: customerId });
  if (paid.error) throw new Error(`Supabase: ${paid.error.message}`);
  if (paid.data === null) throw new PlatformError("งานนี้ชำระเงินแล้ว หรือสถานะงานเปลี่ยนไปแล้ว");
  const receiptNo = paid.data as string;
  if (stage === "deposit") {
    await notify(job.assigned_technician_id, "ลูกค้าจ่ายมัดจำแล้ว", `${job.title} · เริ่มงานได้เลย`, `/jobs/${jobId}`, { kind: "payments" });
    await notify(customerId, "จ่ายมัดจำสำเร็จ", `${job.title} · ${receiptNo}`, `/jobs/${jobId}/receipts/${receiptNo}`, { kind: "payments" });
  } else {
    await notify(job.assigned_technician_id, "ลูกค้าจ่ายส่วนที่เหลือครบแล้ว", job.title, `/jobs/${jobId}`, { kind: "payments" });
    await notify(customerId, "ชำระเงินครบแล้ว", `${job.title} · ${receiptNo}`, `/jobs/${jobId}/receipts/${receiptNo}`, { kind: "payments" });
  }
  return { receiptNo, transfer: stage };
}

export type WalletSummary = {
  available: number;
  held: number;
  earnedTotal: number;
  entries: { id: string; jobId: string; title: string; amount: number; fee: number; status: Payment["status"]; date: string }[];
  withdrawals: {
    id: string;
    amount: number;
    status: "requested" | "paid" | "rejected";
    createdAt: string;
    bankCode: BankCode | null;
    accountNumber: string | null;
  }[];
};

export async function getWallet(technicianId: string): Promise<WalletSummary> {
  const [pays, wds] = await Promise.all([
    supabase
      .from("payments")
      .select("id, job_id, amount, fee, status, created_at, released_at, jobs(title)")
      .eq("technician_id", technicianId)
      .eq("to_center", false)
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("withdrawals")
      .select("id, amount, status, created_at, bank_code, account_number")
      .eq("technician_id", technicianId)
      .order("created_at", { ascending: false })
      .limit(50),
  ]);
  const p = check(pays) ?? [];
  const w = check(wds) ?? [];
  const earnedTotal = p.filter((x) => x.status === "released").reduce((s, x) => s + x.amount - x.fee, 0);
  const held = p.filter((x) => x.status === "held").reduce((s, x) => s + x.amount - x.fee, 0);
  const out = w.filter((x) => x.status !== "rejected").reduce((s, x) => s + x.amount, 0);
  return {
    available: earnedTotal - out,
    held,
    earnedTotal,
    entries: p.map((x) => ({
      id: x.id,
      jobId: x.job_id,
      title: (x.jobs as unknown as { title: string } | null)?.title ?? "",
      amount: x.amount,
      fee: x.fee,
      status: x.status as Payment["status"],
      date: x.released_at ?? x.created_at,
    })),
    withdrawals: w.map((x) => ({
      id: x.id,
      amount: x.amount,
      status: x.status as "requested",
      createdAt: x.created_at,
      bankCode: (x.bank_code ?? null) as BankCode | null,
      accountNumber: (x.account_number ?? null) as string | null,
    })),
  };
}

export type PayoutAccount = { bankCode: BankCode; accountNumber: string; accountName: string; updatedAt: string };

export async function getPayoutAccount(technicianId: string): Promise<PayoutAccount | null> {
  const r = check(
    await supabase
      .from("payout_accounts")
      .select("bank_code, account_number, account_name, updated_at")
      .eq("technician_id", technicianId)
      .maybeSingle(),
  );
  return r
    ? { bankCode: r.bank_code as BankCode, accountNumber: r.account_number, accountName: r.account_name, updatedAt: r.updated_at }
    : null;
}

export async function savePayoutAccount(technicianId: string, p: { bankCode: BankCode; accountNumber: string; accountName: string }) {
  check(
    await supabase.from("payout_accounts").upsert({
      technician_id: technicianId,
      bank_code: p.bankCode,
      account_number: p.accountNumber,
      account_name: p.accountName,
      updated_at: new Date().toISOString(),
    }),
  );
}

/** "ok", or why not: no payout account set, or not enough balance. */
export async function requestWithdrawal(technicianId: string, amount: number) {
  if (!(await getPayoutAccount(technicianId))) return "no_account" as const;
  const { data, error } = await supabase.rpc("request_withdrawal", { p_technician_id: technicianId, p_amount: amount });
  if (error) throw new Error(`Supabase: ${error.message}`);
  if (data !== true) return "insufficient" as const;
  await tellAdmins("มีคำขอถอนเงินรอโอน", `${amount.toLocaleString("th-TH")} บาท · ตรวจบัญชีแล้วโอนด้วยตนเอง`, "/admin?tab=withdraw");
  return "ok" as const;
}

/* ---------------- Account closure ---------------- */

export async function closeAccount(userId: string) {
  const { data, error } = await supabase.rpc("close_account", { p_user_id: userId });
  if (error) throw new Error(`Supabase: ${error.message}`);
  // A closed account stops receiving LINE messages at once.
  if (data === "ok") check(await supabase.from("app_users").update({ line_user_id: null, line_linked_at: null }).eq("id", userId));
  return data as "ok" | "not_found" | "active_jobs" | "balance";
}

/* ---------------- Admin ---------------- */

export async function adminPendingVerifications() {
  const rows = check(
    await supabase
      .from("verification_requests")
      .select("id, doc_type, created_at, user_id, uploads(name, storage_path), app_users(first_name, last_name, phone)")
      .eq("status", "pending")
      .order("created_at", { ascending: true })
      .limit(50),
  );
  const list = rows ?? [];
  const userIds = [...new Set(list.map((r) => r.user_id as string))];
  const [profiles, certs] = userIds.length
    ? await Promise.all([
        supabase
          .from("technician_profiles")
          .select("user_id, birth_date, education_level, education_status, institution, major, skills, experience_years, service_area, bio, photo_path, base_lat, base_lng")
          .in("user_id", userIds)
          .then(check),
        supabase.from("certificates").select("user_id, name, created_at, uploads(storage_path)").in("user_id", userIds).order("created_at").then(check),
      ])
    : [[], []];
  const profileBy = new Map((profiles ?? []).map((p) => [p.user_id as string, p]));
  const certPath = (c: { uploads: unknown }) => (c.uploads as { storage_path: string } | null)?.storage_path;
  const paths = [
    ...list.map((r) => (r.uploads as unknown as { storage_path: string } | null)?.storage_path),
    ...(profiles ?? []).map((p) => p.photo_path as string | null),
    ...(certs ?? []).map(certPath),
  ].filter(Boolean) as string[];
  const signed = paths.length ? ((await supabase.storage.from("certificates").createSignedUrls([...new Set(paths)], 3600)).data ?? []) : [];
  const urlByPath = new Map(signed.map((s) => [s.path, s.signedUrl]));
  const url = (p: string | null | undefined) => (p ? (urlByPath.get(p) ?? null) : null);
  return list.map((r) => {
    const up = r.uploads as unknown as { name: string; storage_path: string } | null;
    const u = r.app_users as unknown as { first_name: string; last_name: string; phone: string } | null;
    const p = profileBy.get(r.user_id as string);
    return {
      profile: p
        ? {
            age: p.birth_date ? ageFrom(p.birth_date as string) : null,
            educationLevel: p.education_level as string,
            educationStatus: p.education_status as string,
            institution: p.institution as string,
            major: p.major as string,
            skills: (p.skills as string[]) ?? [],
            experienceYears: p.experience_years as number,
            serviceArea: p.service_area as string,
            bio: (p.bio as string | null) ?? "",
          }
        : null,
      photoUrl: url(p?.photo_path as string | null),
      pin: p && p.base_lat != null && p.base_lng != null ? { lat: p.base_lat as number, lng: p.base_lng as number } : null,
      certificates: (certs ?? []).filter((c) => c.user_id === r.user_id).map((c) => ({ name: c.name as string, url: url(certPath(c)) })),
      id: r.id,
      userId: r.user_id,
      docType: r.doc_type as DocType,
      createdAt: r.created_at,
      fileName: up?.name ?? "",
      fileUrl: up ? (urlByPath.get(up.storage_path) ?? null) : null,
      name: u ? `${u.first_name} ${u.last_name}` : "",
      phone: u?.phone ?? "",
    };
  });
}

export async function reviewVerification(id: string, approve: boolean, note: string) {
  if (!isId(id)) return false;
  const rows = check(
    await supabase
      .from("verification_requests")
      .update({ status: approve ? "approved" : "rejected", note, reviewed_at: new Date().toISOString() })
      .eq("id", id)
      .eq("status", "pending")
      .select("user_id"),
  );
  const userId = rows?.[0]?.user_id;
  if (!userId) return false;
  if (approve) check(await supabase.from("technician_profiles").update({ verified_at: new Date().toISOString() }).eq("user_id", userId));
  await notify(
    userId,
    approve ? "ยืนยันตัวตนสำเร็จ" : "ยืนยันตัวตนไม่ผ่าน",
    approve ? "โปรไฟล์ของคุณได้ป้าย ยืนยันตัวตนแล้ว" : note || "กรุณาส่งเอกสารใหม่ที่ชัดเจน",
    "/apply",
  );
  return true;
}

export async function adminListUsers(q: string) {
  let query = supabase
    .from("app_users")
    .select("id, phone, first_name, last_name, role, banned_at, closed_at, created_at, password_hash")
    .order("created_at", { ascending: false })
    .limit(100);
  const term = q.replace(/[^0-9a-zA-Z฀-๿ ]/g, "").trim();
  if (term) query = query.or(`phone.ilike.%${term}%,first_name.ilike.%${term}%,last_name.ilike.%${term}%`);
  return (check(await query) ?? []).map((u) => ({
    id: u.id,
    phone: (u.phone ?? "") as string,
    name: `${u.first_name} ${u.last_name}`,
    // Only whether a password is set; the hash itself is dropped here.
    hasPassword: !!u.password_hash,
    closedAt: u.closed_at as string | null,
    role: u.role as "customer" | "technician",
    bannedAt: u.banned_at as string | null,
    createdAt: u.created_at,
  }));
}

export async function setBanned(userId: string, banned: boolean) {
  if (!isId(userId)) return false;
  const rows = check(
    await supabase.from("app_users").update({ banned_at: banned ? new Date().toISOString() : null }).eq("id", userId).select("id"),
  );
  return (rows ?? []).length === 1;
}

export async function adminListJobs() {
  const rows = check(
    await supabase
      .from("jobs")
      .select("id, title, category, status, mode, created_at, app_users!jobs_customer_id_fkey(first_name, last_name), payments(amount, status, receipt_no)")
      .order("created_at", { ascending: false })
      .limit(50),
  );
  return (rows ?? []).map((j) => {
    const c = j.app_users as unknown as { first_name: string; last_name: string } | null;
    // Old jobs have one row; new ones a deposit (+ parts) and a balance. Show the total and the most urgent status.
    const rows = ((Array.isArray(j.payments) ? j.payments : j.payments ? [j.payments] : []) as { amount: number; status: string; receipt_no: string | null }[]);
    const p = rows.length
      ? {
          amount: rows.reduce((sum, r) => sum + r.amount, 0),
          status: rows.some((r) => r.status === "held") ? "held" : rows.some((r) => r.status === "released") ? "released" : "refunded",
          receipt_no: rows.filter((r) => r.receipt_no).at(-1)?.receipt_no ?? null,
        }
      : null;
    return {
      id: j.id,
      title: j.title,
      category: j.category,
      status: j.status as "open" | "assigned" | "completed" | "cancelled",
      createdAt: j.created_at,
      customer: c ? `${c.first_name} ${c.last_name}` : "",
      payment: p ? { amount: p.amount, status: p.status, receiptNo: p.receipt_no } : null,
    };
  });
}

export async function adminListWithdrawals() {
  const rows = check(
    await supabase
      .from("withdrawals")
      .select("id, amount, status, created_at, bank_code, account_number, account_name, app_users(first_name, last_name, phone)")
      .eq("status", "requested")
      .order("created_at", { ascending: true })
      .limit(50),
  );
  return (rows ?? []).map((w) => {
    const u = w.app_users as unknown as { first_name: string; last_name: string; phone: string } | null;
    return {
      id: w.id,
      amount: w.amount,
      createdAt: w.created_at,
      name: u ? `${u.first_name} ${u.last_name}` : "",
      phone: u?.phone ?? "",
      bank: w.bank_code ? { code: w.bank_code as BankCode, number: w.account_number as string, name: w.account_name as string } : null,
    };
  });
}

export async function processWithdrawal(id: string, paid: boolean) {
  if (!isId(id)) return false;
  const rows = check(
    await supabase
      .from("withdrawals")
      .update({ status: paid ? "paid" : "rejected", processed_at: new Date().toISOString() })
      .eq("id", id)
      .eq("status", "requested")
      .select("technician_id, amount"),
  );
  const w = rows?.[0];
  if (!w) return false;
  await notify(
    w.technician_id,
    paid ? "โอนเงินถอนแล้ว" : "คำขอถอนเงินถูกปฏิเสธ",
    `${w.amount.toLocaleString("th-TH")} บาท${paid ? " เข้าพร้อมเพย์เบอร์ที่ลงทะเบียน" : " · ยอดกลับเข้ากระเป๋าแล้ว"}`,
    "/wallet",
    { kind: "payments" },
  );
  return true;
}

/* ---------------- Cancellation and disputes ---------------- */

export type Dispute = {
  openedBy: string;
  reason: string;
  status: "open" | "refunded" | "released";
  note: string;
  createdAt: string;
  resolvedAt: string | null;
};

export async function getDispute(jobId: string): Promise<Dispute | null> {
  if (!isId(jobId)) return null;
  const r = check(
    await supabase
      .from("job_disputes")
      .select("opened_by, reason, status, note, created_at, resolved_at")
      .eq("job_id", jobId)
      .maybeSingle(),
  );
  return r
    ? {
        openedBy: r.opened_by,
        reason: r.reason,
        status: r.status as Dispute["status"],
        note: r.note,
        createdAt: r.created_at,
        resolvedAt: r.resolved_at,
      }
    : null;
}

/** Users whose phone is listed in ADMIN_PHONES. */
async function adminUserIds() {
  const phones = (process.env.ADMIN_PHONES ?? "").split(",").map((p) => p.trim()).filter(Boolean);
  if (!phones.length) return [];
  const rows = check(await supabase.from("app_users").select("id").in("phone", phones));
  return (rows ?? []).map((r) => r.id as string);
}

/** Tells every admin something is waiting. Best effort: never breaks the action that triggered it. */
export async function tellAdmins(title: string, body: string, href: string) {
  try {
    await Promise.all((await adminUserIds()).map((id) => notify(id, title, body, href, { kind: "admin" })));
  } catch (e) {
    console.error("tellAdmins failed", e);
  }
}

async function jobParties(jobId: string) {
  return check(
    await supabase.from("jobs").select("title, customer_id, assigned_technician_id").eq("id", jobId).maybeSingle(),
  );
}

/** Customer cancels an assigned job before paying. */
export async function cancelAssignedJob(jobId: string, customerId: string) {
  if (!isId(jobId)) return false;
  const { data, error } = await supabase.rpc("cancel_assigned_job", { p_job_id: jobId, p_customer_id: customerId });
  if (error) throw new Error(`Supabase: ${error.message}`);
  if (data !== true) return false;
  const job = await jobParties(jobId);
  if (job?.assigned_technician_id)
    await notify(job.assigned_technician_id, "ลูกค้ายกเลิกงาน", job.title, `/jobs/${jobId}`);
  return true;
}

export const DISPUTE_REASON_MIN = 10;
export const DISPUTE_REASON_MAX = 1000;

/** Customer or assigned technician reports a problem on a paid job; money stays held until an admin decides. */
export async function openDispute(jobId: string, userId: string, reason: string) {
  if (!isId(jobId)) throw new PlatformError("ไม่พบงานนี้");
  const { data, error } = await supabase.rpc("open_dispute", { p_job_id: jobId, p_user_id: userId, p_reason: reason });
  if (error) throw new Error(`Supabase: ${error.message}`);
  if (data !== true) throw new PlatformError("แจ้งปัญหาไม่ได้ งานต้องชำระเงินแล้วและยังไม่ปิด หรือมีการแจ้งปัญหาไปแล้ว");
  const job = await jobParties(jobId);
  if (!job) return;
  const other = userId === job.customer_id ? job.assigned_technician_id : job.customer_id;
  if (other) await notify(other, "มีการแจ้งปัญหางาน", `${job.title} · แอดมินจะตรวจสอบและติดต่อกลับ`, `/jobs/${jobId}`);
  for (const id of await adminUserIds()) await notify(id, "ข้อพิพาทใหม่รอตัดสิน", job.title, "/admin?tab=disputes", { kind: "admin" });
}

export async function adminListDisputes() {
  const rows = check(
    await supabase
      .from("job_disputes")
      .select(
        "job_id, opened_by, reason, created_at, jobs(title, customer_id, assigned_technician_id, payments(amount, fee, status))",
      )
      .eq("status", "open")
      .order("created_at", { ascending: true })
      .limit(50),
  );
  type JobJoin = {
    title: string;
    customer_id: string;
    assigned_technician_id: string | null;
    payments: { amount: number; fee: number; status: string }[] | null;
  };
  const list = (rows ?? []).map((d) => ({ ...d, job: d.jobs as unknown as JobJoin | null }));
  const ids = [...new Set(list.flatMap((d) => [d.job?.customer_id, d.job?.assigned_technician_id]).filter(Boolean))] as string[];
  const users = ids.length
    ? (check(await supabase.from("app_users").select("id, first_name, last_name, phone").in("id", ids)) ?? [])
    : [];
  const who = new Map(users.map((u) => [u.id, { name: `${u.first_name} ${u.last_name}`, phone: u.phone }]));
  return list.map((d) => ({
    jobId: d.job_id,
    title: d.job?.title ?? "",
    reason: d.reason,
    createdAt: d.created_at,
    customerId: d.job?.customer_id ?? "",
    openedByCustomer: d.opened_by === d.job?.customer_id,
    // Only held money is decided by the dispute (parts already released stay with the technician).
    amount: (d.job?.payments ?? []).filter((p) => p.status === "held").reduce((sum, p) => sum + p.amount, 0),
    fee: (d.job?.payments ?? []).filter((p) => p.status === "held").reduce((sum, p) => sum + p.fee, 0),
    customer: who.get(d.job?.customer_id ?? "") ?? null,
    technician: who.get(d.job?.assigned_technician_id ?? "") ?? null,
  }));
}

export async function resolveDispute(jobId: string, refund: boolean, note: string) {
  if (!isId(jobId)) return false;
  const { data, error } = await supabase.rpc("resolve_dispute", { p_job_id: jobId, p_refund: refund, p_note: note });
  if (error) throw new Error(`Supabase: ${error.message}`);
  if (data !== true) return false;
  const job = await jobParties(jobId);
  if (job) {
    const why = note ? ` · ${note}` : "";
    await notify(job.customer_id, refund ? "คืนเงินให้คุณแล้ว" : "แอดมินตัดสินให้จ่ายเงินช่าง", `${job.title}${why}`, `/jobs/${jobId}`, { kind: "payments" });
    if (job.assigned_technician_id)
      await notify(
        job.assigned_technician_id,
        refund ? "แอดมินตัดสินคืนเงินลูกค้า" : "งานปิดแล้ว เงินเข้ากระเป๋า",
        `${job.title}${why}`,
        refund ? `/jobs/${jobId}` : "/wallet",
        { kind: "payments" },
      );
  }
  return true;
}

/** Money released to a technician in one calendar year (Bangkok time), for the income report. */
export async function listReleasedPayments(technicianId: string, year: number): Promise<IncomeRow[]> {
  const { from, to } = yearBounds(year);
  const rows = check(
    await supabase
      .from("payments")
      .select("job_id, kind, amount, fee, released_at")
      .eq("technician_id", technicianId)
      .eq("status", "released")
      .eq("to_center", false)
      .gte("released_at", from)
      .lt("released_at", to)
      .limit(5000),
  );
  return (rows ?? []).map((r) => ({ jobId: r.job_id, kind: r.kind ?? "labor", amount: r.amount, fee: r.fee, releasedAt: r.released_at! }));
}
