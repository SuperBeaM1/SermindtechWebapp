import "server-only";
import { createHash } from "node:crypto";
import { supabase } from "./db";
import { payInfo } from "./payment-config";
import { PlatformError, getPayments, isId, nextDue, notify, payNext, payStage } from "./platform";
import { slipProblem, verifySlipImage } from "./slip";

const BUCKET = "certificates"; // private; slips live under "slips/"
const SLIP_TYPES: Record<string, string> = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp" };
export const MAX_SLIP_BYTES = 4 * 1024 * 1024; // the verification service accepts up to 4 MB

/** Tells every admin a slip is waiting. Best effort, like all notifications. */
async function notifyAdmins() {
  const phones = (process.env.ADMIN_PHONES ?? "").split(",").map((p) => p.trim()).filter(Boolean);
  if (!phones.length) return;
  const admins = (await supabase.from("app_users").select("id").in("phone", phones)).data ?? [];
  await Promise.all(
    admins.map((a) => notify(a.id, "มีสลิปชำระเงินรอตรวจสอบ", "ตรวจยอดในแอปธนาคารแล้วกดยืนยันที่แท็บสลิปชำระเงิน", "/admin?tab=slips", { dedupeUnread: true, kind: "admin" })),
  );

}

export type SlipState = { status: "verified" | "pending_review" | "rejected"; note: string; createdAt: string; transfer: "full" | "deposit" | "balance" };

function check<T>(res: { data: T; error: { message: string; code?: string } | null }): T {
  if (res.error) throw new Error(`Supabase: ${res.error.message}`);
  return res.data;
}

/** Latest slip for a job (what the customer sees next to the pay button). */
export async function getLatestSlip(jobId: string): Promise<SlipState | null> {
  if (!isId(jobId)) return null;
  const res = await supabase
    .from("payment_slips")
    .select("status, note, created_at, transfer")
    .eq("job_id", jobId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  // A missing table or a hiccup must not take the whole job page down: show the pay panel without slip history.
  if (res.error) {
    console.error("getLatestSlip failed", res.error.message);
    return null;
  }
  const r = res.data;
  return r ? { status: r.status as SlipState["status"], note: r.note, createdAt: r.created_at, transfer: r.transfer as SlipState["transfer"] } : null;
}

/**
 * The customer uploads a transfer slip for the accepted offer. Verified slips pay the job at once;
 * slips the service cannot confirm wait for an admin. Throws PlatformError with a reason the customer can act on.
 */
export async function submitSlip(jobId: string, customerId: string, file: File): Promise<"verified" | "pending_review"> {
  const info = payInfo();
  if (!info) throw new PlatformError("ระบบรับชำระเงินยังไม่พร้อมใช้งาน กรุณาติดต่อทีมงาน");
  if (!isId(jobId)) throw new PlatformError("ไม่พบงานนี้");
  const ext = SLIP_TYPES[file.type];
  if (!ext) throw new PlatformError("รองรับเฉพาะรูป JPG, PNG หรือ WEBP");
  if (file.size > MAX_SLIP_BYTES) throw new PlatformError("ไฟล์ต้องไม่เกิน 4 MB");

  const job = check(
    await supabase
      .from("jobs")
      .select("customer_id, status, assigned_technician_id, created_at")
      .eq("id", jobId)
      .maybeSingle(),
  );
  if (!job || job.customer_id !== customerId) throw new PlatformError("ไม่พบงานนี้");
  if (job.status !== "assigned" || !job.assigned_technician_id) throw new PlatformError("ชำระเงินได้หลังเลือกช่างแล้วเท่านั้น");
  const due = await nextDue(jobId, job.assigned_technician_id);
  if (!due) throw new PlatformError("งานนี้ชำระเงินครบแล้ว");
  const price = due.amount;

  const since = new Date(Date.now() - 3600_000).toISOString();
  const recent = check(await supabase.from("payment_slips").select("status").eq("job_id", jobId).gte("created_at", since)) ?? [];
  if (recent.some((s) => s.status === "pending_review")) throw new PlatformError("มีสลิปที่รอทีมงานตรวจสอบอยู่แล้ว กรุณารอสักครู่");
  if (recent.length >= 6) throw new PlatformError("ส่งสลิปบ่อยเกินไป กรุณาลองใหม่ในอีกสักครู่");

  // The same image file cannot pay twice. If the image_hash column is not there yet (migration pending), this check is skipped.
  const imageHash = createHash("sha256").update(Buffer.from(await file.arrayBuffer())).digest("hex");
  const dup = await supabase.from("payment_slips").select("id").eq("image_hash", imageHash).neq("status", "rejected").limit(1);
  const hashReady = !dup.error;
  if (dup.error) console.error("slip image_hash check skipped", dup.error.message);
  if (dup.data?.length) throw new PlatformError("สลิปนี้ถูกส่งเข้าระบบแล้ว กรุณาแนบสลิปของการโอนครั้งนี้");

  const outcome = await verifySlipImage(file);
  if (outcome.kind === "unreadable") throw new PlatformError(outcome.note);

  const path = `slips/${jobId}/${crypto.randomUUID()}${ext}`;
  const up = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type });
  if (up.error) throw new Error(`Supabase storage: ${up.error.message}`);
  const drop = () => supabase.storage.from(BUCKET).remove([path]);
  const row = { job_id: jobId, customer_id: customerId, amount: price, transfer: due.stage, storage_path: path, ...(hashReady ? { image_hash: imageHash } : {}) };

  if (outcome.kind !== "ok") {
    const pend = await supabase.from("payment_slips").insert({ ...row, status: "pending_review", note: outcome.note });
    if (pend.error?.code === "23505") {
      await drop();
      throw new PlatformError("สลิปนี้ถูกส่งเข้าระบบแล้ว กรุณาแนบสลิปของการโอนครั้งนี้");
    }
    check(pend);
    await notifyAdmins();
    return "pending_review";
  }

  const { slip } = outcome;
  const problem = slipProblem(slip, { amount: price, jobCreatedAt: new Date(job.created_at) }, info);
  const base = { ...row, trans_ref: slip.transRef, paid_at: slip.paidAt.toISOString() };
  if (problem) {
    check(await supabase.from("payment_slips").insert({ ...base, status: "rejected", note: problem, decided_at: new Date().toISOString() }));
    throw new PlatformError(problem);
  }
  const ins = await supabase.from("payment_slips").insert({ ...base, status: "verified", note: "ตรวจสลิปอัตโนมัติ" }).select("id").single();
  if (ins.error?.code === "23505") {
    await drop();
    throw new PlatformError("สลิปนี้ถูกใช้ชำระเงินไปแล้ว");
  }
  if (ins.error) throw new Error(`Supabase: ${ins.error.message}`);
  try {
    await payNext(jobId, customerId);
  } catch (e) {
    if (!(e instanceof PlatformError)) throw e;
    // Money may have arrived but the job moved on: an admin decides what to do with it.
    check(
      await supabase
        .from("payment_slips")
        .update({ status: "pending_review", note: `สลิปผ่านแต่บันทึกการชำระเงินไม่สำเร็จ: ${e.message}`, decided_at: null })
        .eq("id", ins.data.id),
    );
    await notifyAdmins();
    return "pending_review";
  }
  return "verified";
}

export async function adminPendingSlips() {
  const rows = check(
    await supabase
      .from("payment_slips")
      .select("id, job_id, amount, note, created_at, storage_path, jobs(title), app_users(first_name, last_name, phone)")
      .eq("status", "pending_review")
      .order("created_at", { ascending: true })
      .limit(50),
  );
  const list = rows ?? [];
  const signed = list.length ? ((await supabase.storage.from(BUCKET).createSignedUrls(list.map((r) => r.storage_path), 600)).data ?? []) : [];
  const urlByPath = new Map(signed.map((s) => [s.path, s.signedUrl]));
  return list.map((r) => {
    const u = r.app_users as unknown as { first_name: string; last_name: string; phone: string } | null;
    return {
      id: r.id,
      jobId: r.job_id,
      jobTitle: (r.jobs as unknown as { title: string } | null)?.title ?? "",
      amount: r.amount,
      note: r.note,
      createdAt: r.created_at,
      customer: u ? `${u.first_name} ${u.last_name}` : "",
      phone: u?.phone ?? "",
      imageUrl: urlByPath.get(r.storage_path) ?? null,
    };
  });
}

/** Admin decision on a slip that was not auto-verified. Approving records the payment. */
export async function decideSlip(id: string, approve: boolean, note: string) {
  if (!isId(id)) return "not_found" as const;
  const s = check(
    await supabase.from("payment_slips").select("job_id, customer_id, status, transfer").eq("id", id).eq("status", "pending_review").maybeSingle(),
  );
  if (!s) return "not_found" as const;
  const clean = note.trim().slice(0, 300);
  if (approve) {
    // The slip must pay the transfer that is due now (a deposit slip cannot settle the balance).
    if (payStage(await getPayments(s.job_id)) !== s.transfer) throw new PlatformError("สลิปนี้ไม่ตรงกับยอดที่ต้องชำระตอนนี้ กรุณาปฏิเสธแล้วให้ลูกค้าส่งใหม่");
    await payNext(s.job_id, s.customer_id); // throws PlatformError when the job can no longer be paid
    check(
      await supabase
        .from("payment_slips")
        .update({ status: "verified", note: clean || "แอดมินยืนยันสลิป", decided_at: new Date().toISOString() })
        .eq("id", id),
    );
  } else {
    check(
      await supabase
        .from("payment_slips")
        .update({ status: "rejected", note: clean || "ทีมงานไม่ยืนยันสลิป", decided_at: new Date().toISOString() })
        .eq("id", id),
    );
    await notify(s.customer_id, "สลิปการชำระเงินไม่ผ่านการตรวจสอบ", clean || "กรุณาตรวจสอบยอดและบัญชีผู้รับ แล้วส่งสลิปใหม่", `/jobs/${s.job_id}`, { kind: "payments" });
  }
  return "ok" as const;
}
