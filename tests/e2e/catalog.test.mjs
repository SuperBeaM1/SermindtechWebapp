import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { randomInt } from "node:crypto";
import { IT, api, cleanup, db, makeUser, row, trackCatalog } from "./helpers.mjs";

let customer, admin;
before(async () => {
  customer = await makeUser("customer");
  admin = await makeUser("customer", { phone: process.env.E2E_ADMIN_PHONE, first: "แอดมิน" });
});
after(cleanup);

export const uniqueName = (base) => `${base} e2e-${randomInt(0, 1e9)}`;

/** Creates a catalog item as the admin and returns its id. */
export async function addService(admin, { name = uniqueName("ลง Windows"), price = 450, category = IT } = {}) {
  const r = await api("/api/admin/catalog", { user: admin, json: { category, name, price } });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  trackCatalog(r.body.id);
  return r.body.id;
}

test("admin creates, edits and turns off a service", async () => {
  const name = uniqueName("ล้างเครื่อง");
  const id = await addService(admin, { name, price: 300 });
  assert.deepEqual(Object.values(await row("service_catalog", { id }, "name, price, active")), [name, 300, true]);

  assert.equal((await api(`/api/admin/catalog/${id}`, { user: admin, method: "PATCH", json: { price: 500 } })).status, 200);
  assert.equal((await row("service_catalog", { id }, "price")).price, 500);

  assert.equal((await api(`/api/admin/catalog/${id}`, { user: admin, method: "PATCH", json: { active: false } })).status, 200);
  const { data } = await db.from("service_catalog").select("id").eq("active", true).eq("id", id);
  assert.equal(data.length, 0);
});

test("duplicate name in a category is refused", async () => {
  const name = uniqueName("เปลี่ยนจอ");
  await addService(admin, { name });
  assert.equal((await api("/api/admin/catalog", { user: admin, json: { category: IT, name, price: 900 } })).status, 409);
});

test("bad catalog input is refused", async () => {
  assert.equal((await api("/api/admin/catalog", { user: admin, json: { category: IT, name: uniqueName("x"), price: 50 } })).status, 400);
  const id = await addService(admin);
  assert.equal((await api(`/api/admin/catalog/${id}`, { user: admin, method: "PATCH", json: { price: -1 } })).status, 400);
});

test("non-admin cannot edit catalog", async () => {
  assert.equal((await api("/api/admin/catalog", { user: customer, json: { category: IT, name: uniqueName("x"), price: 450 } })).status, 403);
  const id = await addService(admin);
  assert.equal((await api(`/api/admin/catalog/${id}`, { user: customer, method: "PATCH", json: { price: 999 } })).status, 403);
  assert.equal((await api(`/api/admin/catalog/${id}`, { method: "PATCH", json: { price: 999 } })).status, 403);
});
