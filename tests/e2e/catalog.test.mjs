import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { randomInt } from "node:crypto";
import { IT, api, cleanup, db, makeUser, quotes, requestForm, row, trackCatalog } from "./helpers.mjs";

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

test("request with a service stores its snapshot", async () => {
  const name = uniqueName("ลง Windows");
  const svc = await addService(admin, { name, price: 450 });
  const r = await api("/api/jobs", { user: customer, form: requestForm({ catalogServiceId: svc }) });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const job = await row("jobs", { id: r.body.id }, "catalog_service_id, catalog_name, catalog_price");
  assert.deepEqual([job.catalog_service_id, job.catalog_name, job.catalog_price], [svc, name, 450]);
});

test("catalog change keeps job price", async () => {
  const svc = await addService(admin, { price: 450 });
  const { body } = await api("/api/jobs", { user: customer, form: requestForm({ catalogServiceId: svc }) });
  await api(`/api/admin/catalog/${svc}`, { user: admin, method: "PATCH", json: { price: 900 } });
  assert.equal((await row("jobs", { id: body.id }, "catalog_price")).catalog_price, 450);
});

test("inactive service refused", async () => {
  const svc = await addService(admin);
  await api(`/api/admin/catalog/${svc}`, { user: admin, method: "PATCH", json: { active: false } });
  const r = await api("/api/jobs", { user: customer, form: requestForm({ catalogServiceId: svc }) });
  assert.equal(r.status, 400);
  assert.ok(r.body.errors.catalogServiceId);
});

test("service from another category refused", async () => {
  const svc = await addService(admin, { category: "เขียนเว็บ / แอป" });
  const r = await api("/api/jobs", { user: customer, form: requestForm({ catalogServiceId: svc }) });
  assert.equal(r.status, 400);
  assert.ok(r.body.errors.catalogServiceId);
});

test("admin catalog quote uses the snapshot", async () => {
  const tech = await makeUser("technician");
  const svc = await addService(admin, { price: 450 });
  const { body } = await api("/api/jobs", { user: customer, form: requestForm({ catalogServiceId: svc }) });
  const q = await api(`/api/admin/requests/${body.id}/quote`, {
    user: admin,
    json: { technicianId: tech.id, source: "catalog", servicePrice: 1, travelKm: 2 },
  });
  assert.equal(q.status, 200, JSON.stringify(q.body));
  const offer = await row("job_offers", { job_id: body.id, status: "pending" }, "service_price, price");
  assert.deepEqual([offer.service_price, offer.price], [450, 450]);
  const [v1] = await quotes(body.id);
  assert.deepEqual([v1.source, v1.catalog_service_id], ["catalog", svc]);
});

test("catalog quote on a request without a service is refused", async () => {
  const tech = await makeUser("technician");
  const { body } = await api("/api/jobs", { user: customer, form: requestForm() });
  const q = await api(`/api/admin/requests/${body.id}/quote`, { user: admin, json: { technicianId: tech.id, source: "catalog", travelKm: 2 } });
  assert.equal(q.status, 400);
});

test("admin changes the catalog service when quoting", async () => {
  const tech = await makeUser("technician");
  const picked = await addService(admin, { price: 450 });
  const name = uniqueName("เปลี่ยนจอ");
  const better = await addService(admin, { name, price: 700 });
  const { body } = await api("/api/jobs", { user: customer, form: requestForm({ catalogServiceId: picked }) });
  const q = await api(`/api/admin/requests/${body.id}/quote`, {
    user: admin,
    json: { technicianId: tech.id, source: "catalog", catalogServiceId: better, travelKm: 2 },
  });
  assert.equal(q.status, 200, JSON.stringify(q.body));
  const job = await row("jobs", { id: body.id }, "catalog_service_id, catalog_name, catalog_price");
  assert.deepEqual([job.catalog_service_id, job.catalog_name, job.catalog_price], [better, name, 700]);
  assert.equal((await row("job_offers", { job_id: body.id, status: "pending" }, "service_price")).service_price, 700);
});

test("admin cannot switch to an inactive or other-category service", async () => {
  const tech = await makeUser("technician");
  const picked = await addService(admin, { price: 450 });
  const off = await addService(admin);
  await api(`/api/admin/catalog/${off}`, { user: admin, method: "PATCH", json: { active: false } });
  const web = await addService(admin, { category: "เขียนเว็บ / แอป" });
  const { body } = await api("/api/jobs", { user: customer, form: requestForm({ catalogServiceId: picked }) });
  for (const id of [off, web]) {
    const q = await api(`/api/admin/requests/${body.id}/quote`, { user: admin, json: { technicianId: tech.id, source: "catalog", catalogServiceId: id, travelKm: 2 } });
    assert.equal(q.status, 400);
  }
  assert.equal((await row("jobs", { id: body.id }, "catalog_price")).catalog_price, 450);
});
