import { after, test } from "node:test";
import assert from "node:assert/strict";
import { api, cleanup, cookie, db, makeUser, PIN } from "./helpers.mjs";

after(cleanup);

// 1x1 transparent PNG.
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");

/** A technician who signed up but is not approved yet. */
async function applicant({ photo = true, pin = true } = {}) {
  const user = await makeUser("technician");
  const { error } = await db
    .from("technician_profiles")
    .update({
      verified_at: null,
      photo_path: photo ? `avatars/${user.id}/x.png` : null,
      base_lat: pin ? PIN.lat : null,
      base_lng: pin ? PIN.lng : null,
    })
    .eq("user_id", user.id);
  if (error) throw new Error(error.message);
  return user;
}

async function uploadDoc(user) {
  const form = new FormData();
  form.set("file", new File([PNG], "id.png", { type: "image/png" }));
  const res = await api("/api/uploads", { user, form });
  assert.equal(res.status, 200, JSON.stringify(res.body));
  return res.body.id;
}

const apply = async (user) => api("/api/verification", { user, json: { docType: "national_id", uploadId: await uploadDoc(user) } });

test("application needs a photo", async () => {
  const res = await apply(await applicant({ photo: false }));
  assert.equal(res.status, 409);
  assert.match(res.body.error, /รูปโปรไฟล์/);
  assert.doesNotMatch(res.body.error, /ปักหมุด/);
});

test("application needs a pin", async () => {
  const res = await apply(await applicant({ pin: false }));
  assert.equal(res.status, 409);
  assert.match(res.body.error, /ปักหมุด/);
  assert.doesNotMatch(res.body.error, /รูปโปรไฟล์/);
});

test("complete applicant can apply", async () => {
  const user = await applicant();
  assert.equal((await apply(user)).status, 200);
  const { data } = await db.from("verification_requests").select("status").eq("user_id", user.id);
  assert.deepEqual(data.map((r) => r.status), ["pending"]);
});

test("rejected applicant can apply again", async () => {
  const user = await applicant();
  assert.equal((await apply(user)).status, 200);
  await db.from("verification_requests").update({ status: "rejected", note: "รูปไม่ชัด" }).eq("user_id", user.id);
  assert.equal((await apply(user)).status, 200);
  const { data } = await db.from("verification_requests").select("status").eq("user_id", user.id);
  assert.equal(data.length, 2);
});

test("join page opens with technician chosen", async () => {
  const html = await (await fetch(`${process.env.E2E_BASE}/join`)).text();
  assert.match(html, /สมัครเป็นช่าง/);
  assert.match(html, /<input[^>]*checked=""[^>]*value="technician"|<input[^>]*value="technician"[^>]*checked=""/);
});

let adminUser;
const theAdmin = async () => (adminUser ??= await makeUser("customer", { phone: process.env.E2E_ADMIN_PHONE, first: "แอดมิน" }));

const page = async (user, path) => (await fetch(`${process.env.E2E_BASE}${path}`, { headers: { cookie: cookie(user) } })).text();

test("apply shows missing photo step", async () => {
  const html = await page(await applicant({ photo: false }), "/apply");
  assert.match(html, /ยังไม่ส่งใบสมัคร/);
  assert.match(html, /ใส่รูปโปรไฟล์และปักหมุดที่ตั้งก่อน/);
});

test("apply shows pending", async () => {
  const user = await applicant();
  assert.equal((await apply(user)).status, 200);
  assert.match(await page(user, "/apply"), /รอพิจารณา/);
});

test("apply shows rejection note", async () => {
  const user = await applicant();
  assert.equal((await apply(user)).status, 200);
  await db.from("verification_requests").update({ status: "rejected", note: "รูปไม่ชัดเลย" }).eq("user_id", user.id);
  const html = await page(user, "/apply");
  assert.match(html, /ไม่ผ่าน/);
  assert.match(html, /รูปไม่ชัดเลย/);
});

test("apply shows approved", async () => {
  assert.match(await page(await makeUser("technician"), "/apply"), /ผ่านแล้ว/);
});

test("customer cannot open apply", async () => {
  assert.doesNotMatch(await page(await makeUser("customer"), "/apply"), /ยังไม่ส่งใบสมัคร/);
});

test("admin sees the whole application", async () => {
  const admin = await theAdmin();
  const user = await applicant();
  await db.from("certificates").insert({ user_id: user.id, name: "ใบเซอร์ทดสอบซ่อมคอม" });
  assert.equal((await apply(user)).status, 200);
  const bare = await applicant();
  assert.equal((await apply(bare)).status, 200);
  const html = await page(admin, "/admin?tab=verify");
  assert.match(html, /ผู้สมัครช่าง/);
  assert.match(html, /ใบเซอร์ทดสอบซ่อมคอม/);
  assert.match(html, /ยะลา/);
  assert.match(html, /google\.com\/maps\?q=/);
  assert.match(html, />ไม่มี</);
});

test("pending applicant cannot remove photo or pin", async () => {
  const user = await applicant();
  assert.equal((await apply(user)).status, 200);
  assert.equal((await api("/api/profile/photo", { user, method: "DELETE" })).status, 409);
  assert.equal((await api("/api/profile/location", { user, method: "DELETE" })).status, 409);
  const prof = (await db.from("technician_profiles").select("photo_path, base_lat").eq("user_id", user.id).single()).data;
  assert.ok(prof.photo_path);
  assert.notEqual(prof.base_lat, null);
});

test("admin card translates education level and links last an hour", async () => {
  const admin = await theAdmin();
  const user = await applicant();
  assert.equal((await apply(user)).status, 200);
  const res = await fetch(`${process.env.E2E_BASE}/admin?tab=verify`, { headers: { cookie: `${cookie(admin)}; smt_lang=en` } });
  const html = await res.text();
  assert.match(html, /<dd>Higher vocational diploma/);
  const token = html.match(/token=([\w-]+\.([\w-]+)\.[\w-]+)/)[2];
  const { iat, exp } = JSON.parse(Buffer.from(token, "base64url").toString());
  assert.ok(exp - iat >= 3600, `link lasts ${exp - iat}s`);
});
