import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { randomInt } from "node:crypto";
import { BASE, IT, api, cleanup, db, makeUser, row } from "./helpers.mjs";

const phone = `08999${String(randomInt(0, 100000)).padStart(5, "0")}`;
const profile = {
  birthDate: "2000-05-05", educationLevel: "ปวส.", educationStatus: "จบการศึกษาแล้ว", institution: "วิทยาลัยทดสอบ",
  major: "คอมพิวเตอร์", skills: [IT], experienceYears: "3", serviceArea: "ยะลา", bio: "", certificates: [],
};
let admin, customer, techId, code;

before(async () => {
  admin = await makeUser("customer", { phone: process.env.E2E_ADMIN_PHONE, first: "แอดมิน" });
  customer = await makeUser("customer");
});
after(async () => {
  await db.from("app_users").delete().eq("phone", phone);
  await cleanup();
});

const create = (user, extra = {}) =>
  api("/api/admin/technicians", { user, json: { phone, firstName: "ช่างแมนนวล", lastName: "อัตโนมัติ", technician: profile, ...extra } });
const setup = (json) => fetch(`${BASE}/api/auth/setup-password`, {
  method: "POST", headers: { origin: BASE, "content-type": "application/json" }, body: JSON.stringify(json),
});

test("only an admin can create a technician account", async () => {
  assert.equal((await create(customer)).status, 403);
});

test("admin creates a technician account and gets a 6-digit setup code", async () => {
  const r = await create(admin);
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.match(r.body.code, /^\d{6}$/);
  techId = r.body.id;
  code = r.body.code;
  const u = await row("app_users", { id: techId }, "role, first_name, password_hash, terms_accepted_at");
  assert.equal(u.role, "technician");
  assert.equal(u.password_hash, null);
  assert.equal(u.terms_accepted_at, null);
  const tp = await row("technician_profiles", { user_id: techId }, "skills, verified_at");
  assert.deepEqual(tp.skills, [IT]);
  assert.equal(tp.verified_at, null);
});

test("the same phone cannot be added twice", async () => {
  assert.equal((await create(admin)).status, 409);
});

test("bad profile data is refused", async () => {
  const r = await create(admin, { phone: "0899990999", technician: { ...profile, skills: [] } });
  assert.equal(r.status, 400);
});

test("admin can issue a new code before setup; the old one stops working", async () => {
  const r = await api(`/api/admin/technicians/${techId}/setup-code`, { user: admin });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.match(r.body.code, /^\d{6}$/);
  const old = code;
  code = r.body.code;
  if (old !== code) assert.equal((await setup({ phone, code: old, password: "Abcd1234", acceptTerms: true })).status, 400);
});

test("setup needs the terms accepted and the right code", async () => {
  assert.equal((await setup({ phone, code, password: "Abcd1234", acceptTerms: false })).status, 400);
  const wrong = code === "000000" ? "111111" : "000000";
  assert.equal((await setup({ phone, code: wrong, password: "Abcd1234", acceptTerms: true })).status, 400);
});

test("the technician sets a password with the code, signs in, and the code is used up", async () => {
  const r = await setup({ phone, code, password: "Abcd1234", acceptTerms: true });
  assert.equal(r.status, 200, await r.text());
  assert.match(r.headers.get("set-cookie") ?? "", /smt_session=/);
  const u = await row("app_users", { id: techId }, "password_hash, terms_version");
  assert.ok(u.password_hash);
  assert.ok(u.terms_version);
  assert.equal((await setup({ phone, code, password: "Abcd9999", acceptTerms: true })).status, 410);
  const login = await fetch(`${BASE}/api/auth/login`, {
    method: "POST", headers: { origin: BASE, "content-type": "application/json" }, body: JSON.stringify({ phone, password: "Abcd1234" }),
  });
  assert.equal(login.status, 200);
});

test("a new setup code is refused once the technician has a password", async () => {
  assert.equal((await api(`/api/admin/technicians/${techId}/setup-code`, { user: admin })).status, 409);
});
