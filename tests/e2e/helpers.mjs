// Shared helpers for e2e tests. Runs only through scripts/e2e.mjs, which checks the DB is the test one.
import { createHmac, randomInt } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

export const BASE = process.env.E2E_BASE;
if (!BASE) throw new Error("Run e2e tests with: npm run test:e2e");

export const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const SECRET = process.env.SESSION_SECRET;
const created = [];
const catalogIds = [];

/** Remember a catalog row made by a test so cleanup removes it. */
export const trackCatalog = (id) => catalogIds.push(id);
export const IT = "คอมพิวเตอร์ / IT";
export const PIN = { lat: 6.5413, lng: 101.2803 };

const fakePhone = () => `08999${String(randomInt(0, 100000)).padStart(5, "0")}`;

/** Creates a signed-up user who accepted the terms. Technicians are verified, with an IT skill and a pin. */
export async function makeUser(role, { phone = fakePhone(), first = "ทดสอบ" } = {}) {
  const technician =
    role === "technician"
      ? { birthDate: "2004-01-01", educationLevel: "ปวส.", educationStatus: "studying", institution: "วิทยาลัยทดสอบ",
          major: "คอมพิวเตอร์", skills: [IT], experienceYears: 1, serviceArea: "ยะลา" }
      : null;
  const { data: id, error } = await db.rpc("register_user", {
    p_phone: phone, p_first_name: first, p_last_name: "อัตโนมัติ", p_role: role, p_technician: technician,
  });
  if (error) throw new Error(`register_user: ${error.message}`);
  created.push(id);
  await must(db.from("app_users").update({ terms_accepted_at: new Date().toISOString(), terms_version: "2026-12-08.1" }).eq("id", id));
  if (role === "technician")
    await must(db.from("technician_profiles").update({ verified_at: new Date().toISOString(), base_lat: PIN.lat, base_lng: PIN.lng }).eq("user_id", id));
  return { id, phone, role };
}

async function must(q) {
  const { error } = await q;
  if (error) throw new Error(error.message);
}

/** Session cookie, signed the same way as src/lib/auth.ts. */
export function cookie(user) {
  const payload = `${user.id}.${Date.now() + 3600_000}`;
  return `smt_session=${payload}.${createHmac("sha256", SECRET).update(payload).digest("base64url")}; smt_in=1`;
}

/** Calls the app. `json` sends a JSON body, `form` a FormData. Returns { status, body }. */
export async function api(path, { user, method = "POST", json, form } = {}) {
  const headers = { origin: BASE };
  if (user) headers.cookie = cookie(user);
  let body;
  if (json !== undefined) {
    headers["content-type"] = "application/json";
    body = JSON.stringify(json);
  } else if (form) body = form;
  const res = await fetch(`${BASE}${path}`, { method, headers, body, redirect: "manual" });
  const text = await res.text();
  let parsed = text;
  try {
    parsed = JSON.parse(text);
  } catch {}
  return { status: res.status, body: parsed };
}

/** A repair request form as the customer page sends it. */
export function requestForm(extra = {}) {
  const f = new FormData();
  f.set("data", JSON.stringify({
    mode: "express", category: IT, title: "คอมเปิดไม่ติด (e2e)", description: "เปิดเครื่องแล้วไฟไม่เข้า ทดสอบอัตโนมัติ",
    area: "เมืองยะลา ยะลา", addressDetail: "", lat: PIN.lat + 0.05, lng: PIN.lng, handover: "onsite", contactPref: "chat", callTime: "", ...extra,
  }));
  return f;
}

export async function row(table, match, cols = "*") {
  let q = db.from(table).select(cols);
  for (const [k, v] of Object.entries(match)) q = q.eq(k, v);
  const { data, error } = await q.maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

/** Deletes every user made in this run. Jobs, offers, payments and the rest go with them (on delete cascade). */
export async function cleanup() {
  if (catalogIds.length) await must(db.from("service_catalog").delete().in("id", catalogIds.splice(0)));
  if (!created.length) return;
  // Jobs first: deleting users and their jobs in one statement can set job_quotes.technician_id
  // to null on a quote whose job is being deleted, which fails its job_id foreign key.
  await must(db.from("jobs").delete().in("customer_id", created));
  await must(db.from("app_users").delete().in("id", created.splice(0)));
}

/** Every quote version of a job, oldest first. */
export async function quotes(jobId) {
  const { data, error } = await db.from("job_quotes").select("*").eq("job_id", jobId).order("version");
  if (error) throw new Error(error.message);
  return data;
}

/** The technician an admin picked accepts the job, so the customer can see and take the quote. */
export async function techAccept(jobId, tech) {
  const r = await api(`/api/jobs/${jobId}/tech-response`, { user: tech, json: { accept: true } });
  if (r.status !== 200) throw new Error(`techAccept: ${r.status} ${JSON.stringify(r.body)}`);
}
