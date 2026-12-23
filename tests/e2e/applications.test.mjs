import { after, test } from "node:test";
import assert from "node:assert/strict";
import { api, cleanup, db, makeUser, PIN } from "./helpers.mjs";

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
});

test("application needs a pin", async () => {
  const res = await apply(await applicant({ pin: false }));
  assert.equal(res.status, 409);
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
