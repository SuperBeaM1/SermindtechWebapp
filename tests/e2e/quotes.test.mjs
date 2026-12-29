import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { api, cleanup, makeUser, quotes, requestForm, row, techAccept } from "./helpers.mjs";

let customer, tech, admin;
before(async () => {
  customer = await makeUser("customer");
  tech = await makeUser("technician");
  admin = await makeUser("customer", { phone: process.env.E2E_ADMIN_PHONE, first: "แอดมิน" });
});
after(cleanup);

const SSD = { name: "SSD 512GB", qty: 1, unitPrice: 1200 };
const newJob = async () => (await api("/api/jobs", { user: customer, form: requestForm() })).body.id;
const quote = async (jobId, body) => {
  const r = await api(`/api/admin/requests/${jobId}/quote`, { user: admin, json: { technicianId: tech.id, source: "manual", ...body } });
  if (r.status === 200) await techAccept(jobId, tech);
  return r;
};

test("manual quote with parts: totals and fee exclude parts", async () => {
  const jobId = await newJob();
  const q = await quote(jobId, { servicePrice: 500, travelKm: 10, parts: [SSD] });
  assert.equal(q.status, 200, JSON.stringify(q.body));
  const offer = await row("job_offers", { job_id: jobId, status: "pending" }, "id, price, parts_total");
  assert.deepEqual([offer.price, offer.parts_total], [1735, 1200]);
  assert.equal((await api(`/api/offers/${offer.id}/accept`, { user: customer })).status, 200);
  assert.equal((await api(`/api/jobs/${jobId}/pay`, { user: customer })).status, 200);
  // No promo set on the test DB: 30% of labor only. Deposit = 250 labor + 35 travel; parts released at once.
  const dep = await row("payments", { job_id: jobId, transfer: "deposit", kind: "labor" }, "amount, fee, status");
  assert.deepEqual([dep.amount, dep.fee, dep.status], [285, 75, "held"]);
  const parts = await row("payments", { job_id: jobId, kind: "parts" }, "amount, fee, status, to_center");
  assert.deepEqual([parts.amount, parts.fee, parts.status, parts.to_center], [1200, 0, "held", true]);
  const [v1] = await quotes(jobId);
  assert.deepEqual([v1.status, v1.total, v1.fee, v1.parts_total], ["accepted", 1735, 150, 1200]);
});

test("re-quote keeps history", async () => {
  const jobId = await newJob();
  assert.equal((await quote(jobId, { servicePrice: 500, travelKm: 2 })).status, 200);
  assert.equal((await quote(jobId, { servicePrice: 400, travelKm: 2 })).status, 200);
  const [v1, v2] = await quotes(jobId);
  assert.deepEqual([v1.version, v1.status, v2.version, v2.status], [1, "superseded", 2, "pending"]);
  for (const v of [v1, v2]) assert.match(v.quote_no, /^QT-\d{4}-\d{6}$/);
  assert.notEqual(v1.quote_no, v2.quote_no);
});

test("reject keeps the reason", async () => {
  const jobId = await newJob();
  await quote(jobId, { servicePrice: 500, travelKm: 2 });
  const r = await api(`/api/jobs/${jobId}/quote`, { user: customer, method: "DELETE", json: { reason: "แพงไป" } });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const [v1] = await quotes(jobId);
  assert.deepEqual([v1.status, v1.reject_reason], ["rejected", "แพงไป"]);
});

test("old offer cannot be accepted after re-quote", async () => {
  const jobId = await newJob();
  await quote(jobId, { servicePrice: 500, travelKm: 2 });
  const old = await row("job_offers", { job_id: jobId, status: "pending" }, "id");
  await quote(jobId, { servicePrice: 450, travelKm: 2 });
  assert.equal((await api(`/api/offers/${old.id}/accept`, { user: customer })).status, 409);
});

test("server ignores client totals", async () => {
  const jobId = await newJob();
  assert.equal((await quote(jobId, { servicePrice: 500, travelKm: 2, parts: [SSD], total: 1, fee: 0, partsTotal: 0 })).status, 200);
  const [v1] = await quotes(jobId);
  assert.deepEqual([v1.total, v1.fee, v1.parts_total], [1700, 150, 1200]);
});

test("bad parts refused", async () => {
  const jobId = await newJob();
  const r = await quote(jobId, { servicePrice: 500, travelKm: 2, parts: [{ name: "x", qty: 0, unitPrice: 1 }] });
  assert.equal(r.status, 400);
  assert.equal((await quotes(jobId)).length, 0);
});

test("declined request withdraws its pending quote", async () => {
  const jobId = await newJob();
  await quote(jobId, { servicePrice: 500, travelKm: 2 });
  const d = await api(`/api/admin/requests/${jobId}/decline`, { user: admin, json: { reason: "นอกพื้นที่ให้บริการของเรา" } });
  assert.equal(d.status, 200, JSON.stringify(d.body));
  const [v1] = await quotes(jobId);
  assert.equal(v1.status, "withdrawn");
});

test("quote page: owner, quoted technician and admin see it, other customer sees nothing", async () => {
  const other = await makeUser("customer");
  const jobId = await newJob();
  await quote(jobId, { servicePrice: 500, travelKm: 2, parts: [SSD] });
  const [v1] = await quotes(jobId);
  const path = `/jobs/${jobId}/quotes/${v1.quote_no}`;
  for (const u of [customer, tech, admin]) {
    const r = await api(path, { user: u, method: "GET" });
    assert.equal(r.status, 200, `${u.role} ${r.status}`);
    assert.ok(String(r.body).includes(v1.quote_no));
    assert.ok(String(r.body).includes("SSD 512GB"));
  }
  // Pages stream, so notFound() keeps status 200 (see src/proxy.ts). What matters: no quote data reaches others.
  const denied = await api(path, { user: other, method: "GET" });
  // The quote number is in the URL the visitor typed, which Next echoes in the page data, so check document content.
  assert.ok(!String(denied.body).includes("ยอดรวมที่ต้องชำระ"), "other customer must not see the quote");
  assert.ok(!String(denied.body).includes("SSD 512GB"), "other customer must not see the parts");
  const missing = await api(`/jobs/${jobId}/quotes/QT-1999-000001`, { user: customer, method: "GET" });
  assert.ok(!String(missing.body).includes("ยอดรวมที่ต้องชำระ"), "unknown quote number shows no quote");
});

test("technician payout leaves out parts, which the center buys", async () => {
  const jobId = await newJob();
  await quote(jobId, { servicePrice: 500, travelKm: 2, parts: [SSD] });
  const offer = await row("job_offers", { job_id: jobId, status: "pending" }, "id");
  assert.equal((await api(`/api/offers/${offer.id}/accept`, { user: customer })).status, 200);
  const page = String((await api(`/jobs/${jobId}`, { user: tech, method: "GET" })).body);
  // 500 labor + 1,200 parts = 1,700; fee 30% of 500 = 150; technician gets 350. Parts stay with the center.
  assert.ok(page.includes("คุณจะได้รับ 350"), "payout is labor minus the fee");
  assert.ok(!page.includes("1,550"));
});

test("quoted technician sees the quote history link", async () => {
  const jobId = await newJob();
  await quote(jobId, { servicePrice: 500, travelKm: 2 });
  const [v1] = await quotes(jobId);
  const page = String((await api(`/jobs/${jobId}`, { user: tech, method: "GET" })).body);
  assert.ok(page.includes(`/jobs/${jobId}/quotes/${v1.quote_no}`), "quoted technician must get a link to the quote");
});

test("admin gets working links: back to requests, and from the request list to the quote", async () => {
  const jobId = await newJob();
  await quote(jobId, { servicePrice: 500, travelKm: 2 });
  const [v1] = await quotes(jobId);
  const doc = String((await api(`/jobs/${jobId}/quotes/${v1.quote_no}`, { user: admin, method: "GET" })).body);
  assert.ok(doc.includes('href="/admin?tab=requests"'), "admin back link goes to the request list");
  const list = String((await api("/admin?tab=requests", { user: admin, method: "GET" })).body);
  assert.ok(list.includes(`/jobs/${jobId}/quotes/${v1.quote_no}`), "request list links the pending quote");
});
