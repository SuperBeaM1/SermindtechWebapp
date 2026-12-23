import "server-only";
import { supabase } from "./db";
import { roundPin, sniffImageExt } from "./dispatch";

// Technician base location (for travel pricing) and profile photo. Both live on technician_profiles.
const BUCKET = "certificates"; // private bucket; photos under avatars/<user_id>/
export const PHOTO_MAX_BYTES = 2 * 1024 * 1024;
const PHOTO_TYPE = { ".jpg": "image/jpeg", ".png": "image/png", ".webp": "image/webp" } as const;

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(`Supabase: ${res.error.message}`);
  return res.data;
}

export type TechExtras = { baseLat: number | null; baseLng: number | null; photoUrl: string | null };

export async function getTechExtras(userId: string): Promise<TechExtras> {
  const row = check(
    await supabase.from("technician_profiles").select("base_lat, base_lng, photo_path").eq("user_id", userId).maybeSingle(),
  );
  return { baseLat: row?.base_lat ?? null, baseLng: row?.base_lng ?? null, photoUrl: await technicianPhotoUrl(row?.photo_path ?? null) };
}

/** Cheap check for the dashboard reminder: no signed URL. */
export async function getTechSetup(userId: string): Promise<{ hasPhoto: boolean; hasPin: boolean }> {
  const row = check(
    await supabase.from("technician_profiles").select("base_lat, base_lng, photo_path").eq("user_id", userId).maybeSingle(),
  );
  return { hasPhoto: !!row?.photo_path, hasPin: row?.base_lat != null && row?.base_lng != null };
}

export async function saveBaseLocation(userId: string, lat: number, lng: number) {
  check(await supabase.from("technician_profiles").update({ base_lat: roundPin(lat), base_lng: roundPin(lng) }).eq("user_id", userId));
}

/** Pending applications keep their photo and pin so admins review what was sent. */
async function applicationPending(userId: string) {
  const rows = check(await supabase.from("verification_requests").select("id").eq("user_id", userId).eq("status", "pending").limit(1));
  return (rows ?? []).length > 0;
}
export const PENDING_KEEP = "ใบสมัครช่างรอพิจารณาอยู่ ลบไม่ได้ เปลี่ยนเป็นข้อมูลใหม่แทนได้";

/** Returns an error to show, or null when cleared. */
export async function clearBaseLocation(userId: string): Promise<string | null> {
  if (await applicationPending(userId)) return PENDING_KEEP;
  check(await supabase.from("technician_profiles").update({ base_lat: null, base_lng: null }).eq("user_id", userId));
  return null;
}

/** Returns an error the technician can act on, or null when saved. */
export async function saveTechPhoto(userId: string, file: File): Promise<string | null> {
  if (file.size > PHOTO_MAX_BYTES) return "รูปต้องไม่เกิน 2 MB";
  const bytes = new Uint8Array(await file.arrayBuffer());
  const ext = sniffImageExt(bytes);
  if (!ext) return "รองรับเฉพาะรูป JPG, PNG หรือ WEBP";
  const path = `avatars/${userId}/${crypto.randomUUID()}${ext}`;
  const up = await supabase.storage.from(BUCKET).upload(path, bytes, { contentType: PHOTO_TYPE[ext] });
  if (up.error) throw new Error(`Supabase storage: ${up.error.message}`);
  const old = check(await supabase.from("technician_profiles").select("photo_path").eq("user_id", userId).maybeSingle());
  const saved = await supabase.from("technician_profiles").update({ photo_path: path }).eq("user_id", userId);
  if (saved.error) {
    await supabase.storage.from(BUCKET).remove([path]);
    throw new Error(`Supabase: ${saved.error.message}`);
  }
  if (old?.photo_path) await supabase.storage.from(BUCKET).remove([old.photo_path]);
  return null;
}

/** Returns an error to show, or null when removed. */
export async function removeTechPhoto(userId: string): Promise<string | null> {
  if (await applicationPending(userId)) return PENDING_KEEP;
  const old = check(await supabase.from("technician_profiles").select("photo_path").eq("user_id", userId).maybeSingle());
  check(await supabase.from("technician_profiles").update({ photo_path: null }).eq("user_id", userId));
  if (old?.photo_path) await supabase.storage.from(BUCKET).remove([old.photo_path]);
  return null;
}

/** Short-lived link. Only call it for a technician the viewer may see (themselves, admins, or the job's quoted/assigned technician). */
export async function technicianPhotoUrl(path: string | null): Promise<string | null> {
  if (!path) return null;
  const res = await supabase.storage.from(BUCKET).createSignedUrl(path, 3600);
  return res.data?.signedUrl ?? null;
}
