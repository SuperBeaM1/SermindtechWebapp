import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { randomInt } from "node:crypto";
import { api, BASE, cleanup, db, IT, makeUser } from "./helpers.mjs";

let admin, customer;
// Fake test numbers 0899990010-0899990019: exactly enough for one run, cleared before and after.
const POOL = Array.from({ length: 10 }, (_, i) => `08999900${10 + i}`);
const phones = [];

before(async () => {
  await db.from("guest_consults").delete().in("phone", POOL);
  admin = await makeUser("customer", { phone: process.env.E2E_ADMIN_PHONE, first: "แอดมิน" });
  customer = await makeUser("customer");
});

after(async () => {
  if (phones.length) await db.from("guest_consults").delete().in("phone", phones);
  await cleanup();
});

const guestPhone = () => {
  const p = POOL[phones.length];
  if (!p) throw new Error("guest phone pool used up");
  phones.push(p);
  return p;
};
// Each test posts from its own address so the per-IP limit does not leak between tests.
const ip = () => `10.${randomInt(0, 255)}.${randomInt(0, 255)}.${randomInt(1, 255)}`;

async function post(json, from = ip()) {
  const res = await fetch(`${BASE}/api/consults`, {
    method: "POST",
    headers: { origin: BASE, "content-type": "application/json", "x-forwarded-for": from },
    body: JSON.stringify(json),
  });
  return { status: res.status, body: await res.json().catch(() => ({})) };
}

const consult = (phone) => ({ name: "ลูกค้า ทดสอบ", phone, category: IT, description: "โน้ตบุ๊กเปิดไม่ติด มีไฟกะพริบ" });
const rowsFor = async (phone) => (await db.from("guest_consults").select("*").eq("phone", phone)).data ?? [];

test("guest can leave a consult without signing in", async () => {
  const phone = guestPhone();
  const res = await post({ ...consult(phone), phone: `${phone.slice(0, 3)}-${phone.slice(3, 6)}-${phone.slice(6)}` });
  assert.equal(res.status, 200, JSON.stringify(res.body));
  const rows = await rowsFor(phone);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].status, "new");
  assert.equal(rows[0].responded_at, null);
});

test("consult form rejects bad input", async () => {
  const res = await post({ name: "", phone: "123", category: "ประปา", description: "สั้น" });
  assert.equal(res.status, 400);
  assert.deepEqual(Object.keys(res.body.errors).sort(), ["category", "description", "name", "phone"]);
});

test("a quick resend does not create a second consult", async () => {
  const phone = guestPhone();
  assert.equal((await post(consult(phone))).status, 200);
  assert.equal((await post(consult(phone))).status, 200);
  assert.equal((await rowsFor(phone)).length, 1);
});

test("hidden bot field is accepted but not saved", async () => {
  const phone = guestPhone();
  assert.equal((await post({ ...consult(phone), website: "spam.example.com" })).status, 200);
  assert.equal((await rowsFor(phone)).length, 0);
});

test("one address is limited to 5 consults per 15 minutes", async () => {
  const from = ip();
  for (let i = 0; i < 5; i++) assert.equal((await post(consult(guestPhone()), from)).status, 200);
  assert.equal((await post(consult(guestPhone()), from)).status, 429);
});

test("only an admin can mark a consult, and the first mark stamps the reply time", async () => {
  const phone = guestPhone();
  await post(consult(phone));
  const [row] = await rowsFor(phone);
  const url = `/api/admin/consults/${row.id}`;
  assert.equal((await api(url, { user: customer, method: "PATCH", json: { status: "contacted" } })).status, 403);
  assert.equal((await api(url, { user: admin, method: "PATCH", json: { status: "bogus" } })).status, 400);
  assert.equal((await api(url, { user: admin, method: "PATCH", json: { status: "contacted" } })).status, 200);
  const [contacted] = await rowsFor(phone);
  assert.equal(contacted.status, "contacted");
  assert.equal(contacted.handled_by, admin.id);
  assert.ok(contacted.responded_at);
  assert.equal((await api(url, { user: admin, method: "PATCH", json: { status: "closed" } })).status, 200);
  const [closed] = await rowsFor(phone);
  assert.equal(closed.status, "closed");
  assert.equal(closed.responded_at, contacted.responded_at);
});

test("unknown consult id is a 404", async () => {
  const res = await api("/api/admin/consults/00000000-0000-0000-0000-000000000000", { user: admin, method: "PATCH", json: { status: "closed" } });
  assert.equal(res.status, 404);
});
