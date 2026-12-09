// Data retention purge. No "server-only" import: also run by the Netlify scheduled function.
import type { SupabaseClient } from "@supabase/supabase-js";

export const CLOSED_ACCOUNT_RETENTION_DAYS = 90;
export const VERIFY_DOC_RETENTION_DAYS = 365;
const CERT_BUCKET = "certificates";
const PHOTO_BUCKET = "job-photos";
const DAY = 86_400_000;

async function rows<T>(q: PromiseLike<{ data: T[] | null; error: { message: string } | null }>) {
  const r = await q;
  if (r.error) throw new Error(`Supabase: ${r.error.message}`);
  return r.data ?? [];
}
async function run(q: PromiseLike<{ error: { message: string } | null }>) {
  const r = await q;
  if (r.error) throw new Error(`Supabase: ${r.error.message}`);
}
async function removeFiles(db: SupabaseClient, bucket: string, paths: string[]) {
  if (!paths.length) return;
  const r = await db.storage.from(bucket).remove(paths);
  if (r.error) throw new Error(`Supabase storage: ${r.error.message}`);
}

/** Purges one closed account: files, profile, contact data. Payments, jobs and reviews stay, anonymised. */
async function purgeUser(db: SupabaseClient, userId: string) {
  const uploads = await rows<{ id: string; storage_path: string }>(
    db.from("uploads").select("id, storage_path").eq("owner_id", userId),
  );
  await removeFiles(db, CERT_BUCKET, uploads.map((u) => u.storage_path));
  if (uploads.length) await run(db.from("uploads").delete().in("id", uploads.map((u) => u.id)));

  const jobs = await rows<{ id: string }>(db.from("jobs").select("id").eq("customer_id", userId));
  const jobIds = jobs.map((j) => j.id);
  if (jobIds.length) {
    const photos = await rows<{ id: string; storage_path: string }>(
      db.from("job_photos").select("id, storage_path").in("job_id", jobIds),
    );
    await removeFiles(db, PHOTO_BUCKET, photos.map((p) => p.storage_path));
    if (photos.length) await run(db.from("job_photos").delete().in("id", photos.map((p) => p.id)));
    await run(db.from("jobs").update({ address_detail: "", lat: null, lng: null }).in("id", jobIds));
  }

  await run(db.from("job_messages").update({ body: "[ข้อความถูกลบเมื่อปิดบัญชี]" }).eq("sender_id", userId));
  await run(db.from("certificates").delete().eq("user_id", userId));
  await run(db.from("verification_requests").delete().eq("user_id", userId));
  await run(db.from("technician_profiles").delete().eq("user_id", userId));
  await run(db.from("payout_accounts").delete().eq("technician_id", userId));
  await run(db.from("notifications").delete().eq("user_id", userId));
  await run(
    db
      .from("app_users")
      .update({ first_name: "ผู้ใช้", last_name: "ที่ปิดบัญชี", phone: null, email: null, email_verified_at: null, line_user_id: null, line_linked_at: null, purged_at: new Date().toISOString() })
      .eq("id", userId),
  );
}

export async function purgeExpiredData(db: SupabaseClient, now = Date.now()) {
  // Rate-limit counters (IP addresses) are only needed for the current window.
  await run(db.from("rate_limits").delete().lt("window_start", new Date(now - DAY).toISOString()));
  const closedBefore = new Date(now - CLOSED_ACCOUNT_RETENTION_DAYS * DAY).toISOString();
  const users = await rows<{ id: string }>(
    db.from("app_users").select("id").lt("closed_at", closedBefore).is("purged_at", null).limit(50),
  );
  for (const u of users) await purgeUser(db, u.id);

  // ID documents: delete the file a year after review. The verified badge stays on the profile.
  const reviewedBefore = new Date(now - VERIFY_DOC_RETENTION_DAYS * DAY).toISOString();
  const docRows = await rows<{ upload_id: string; uploads: unknown }>(
    db
      .from("verification_requests")
      .select("upload_id, uploads(storage_path)")
      .neq("status", "pending")
      .lt("reviewed_at", reviewedBefore)
      .limit(200),
  );
  // to-one join: PostgREST returns an object, typed loosely here.
  const docs = docRows.map((d) => ({ upload_id: d.upload_id, uploads: d.uploads as { storage_path: string } | null }));
  await removeFiles(db, CERT_BUCKET, docs.flatMap((d) => (d.uploads ? [d.uploads.storage_path] : [])));
  if (docs.length) await run(db.from("uploads").delete().in("id", docs.map((d) => d.upload_id)));

  return { purgedUsers: users.length, deletedIdDocs: docs.length };
}
