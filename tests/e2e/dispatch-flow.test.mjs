import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { api, cleanup, makeUser, requestForm, row, techAccept } from "./helpers.mjs";

let customer, other, tech, admin;
before(async () => {
  customer = await makeUser("customer");
  other = await makeUser("customer");
  tech = await makeUser("technician");
  admin = await makeUser("customer", { phone: process.env.E2E_ADMIN_PHONE, first: "แอดมิน" });
});
after(cleanup);

test("signed-out and technician users cannot create a request", async () => {
  assert.equal((await api("/api/jobs", { form: requestForm() })).status, 401);
  assert.equal((await api("/api/jobs", { user: tech, form: requestForm() })).status, 403);
});

test("request without a pin is refused", async () => {
  const r = await api("/api/jobs", { user: customer, form: requestForm({ lat: null, lng: null }) });
  assert.equal(r.status, 400);
  assert.ok(r.body.errors.lat);
});

test("full flow: request, quote with travel fee, accept, pay, complete, review", async () => {
  const made = await api("/api/jobs", { user: customer, form: requestForm() });
  assert.equal(made.status, 200, JSON.stringify(made.body));
  const jobId = made.body.id;

  // Only an admin may quote.
  const quote = { technicianId: tech.id, servicePrice: 500, travelKm: 10 };
  assert.notEqual((await api(`/api/admin/requests/${jobId}/quote`, { user: customer, json: { ...quote, source: "manual" } })).status, 200);
  const q = await api(`/api/admin/requests/${jobId}/quote`, { user: admin, json: { ...quote, source: "manual" } });
  assert.equal(q.status, 200, JSON.stringify(q.body));
  await techAccept(jobId, tech);
  assert.equal((await row("jobs", { id: jobId }, "status")).status, "quoted");

  // 10 km: first 5 free, then 5 x 7 = 35 baht.
  const offer = await row("job_offers", { job_id: jobId, status: "pending" }, "id, service_price, travel_fee, quoted_by");
  assert.deepEqual([offer.service_price, offer.travel_fee, offer.quoted_by], [500, 35, admin.id]);

  // Another customer cannot accept this quote.
  assert.notEqual((await api(`/api/offers/${offer.id}/accept`, { user: other })).status, 200);
  const acc = await api(`/api/offers/${offer.id}/accept`, { user: customer });
  assert.equal(acc.status, 200, JSON.stringify(acc.body));
  const job = await row("jobs", { id: jobId }, "status, assigned_technician_id");
  assert.deepEqual([job.status, job.assigned_technician_id], ["assigned", tech.id]);

  // Deposit: half the labor (250) + full travel (35). Balance: the other 250.
  const pay = await api(`/api/jobs/${jobId}/pay`, { user: customer });
  assert.equal(pay.status, 200, JSON.stringify(pay.body));
  const dep = await row("payments", { job_id: jobId, transfer: "deposit" }, "status, amount");
  assert.deepEqual([dep.status, dep.amount], ["held", 285]);

  // The job cannot be closed before the balance is paid.
  assert.notEqual((await api(`/api/jobs/${jobId}/status`, { user: customer, json: { to: "completed" } })).status, 200);
  assert.equal((await row("jobs", { id: jobId }, "status")).status, "assigned");

  const pay2 = await api(`/api/jobs/${jobId}/pay`, { user: customer });
  assert.equal(pay2.status, 200, JSON.stringify(pay2.body));
  assert.equal((await row("payments", { job_id: jobId, transfer: "balance" }, "amount")).amount, 250);
  assert.notEqual(pay2.body.receiptNo, pay.body.receiptNo);
  assert.equal((await api(`/api/jobs/${jobId}/pay`, { user: customer })).status, 409);

  const done = await api(`/api/jobs/${jobId}/status`, { user: customer, json: { to: "completed" } });
  assert.equal(done.status, 200, JSON.stringify(done.body));
  assert.equal((await row("jobs", { id: jobId }, "status")).status, "completed");
  for (const transfer of ["deposit", "balance"])
    assert.equal((await row("payments", { job_id: jobId, transfer }, "status")).status, "released");

  const rev = await api(`/api/jobs/${jobId}/review`, { user: customer, json: { rating: 5, comment: "ดีมาก" } });
  assert.equal(rev.status, 200, JSON.stringify(rev.body));
});

test("customer rejects a quote and the request goes back to the admin", async () => {
  const { body } = await api("/api/jobs", { user: customer, form: requestForm() });
  const jobId = body.id;
  assert.equal((await api(`/api/admin/requests/${jobId}/quote`, { user: admin, json: { technicianId: tech.id, servicePrice: 300, travelKm: 2, source: "manual" } })).status, 200);
  await techAccept(jobId, tech);
  const r = await api(`/api/jobs/${jobId}/quote`, { user: customer, method: "DELETE", json: { reason: "แพงไป" } });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal((await row("jobs", { id: jobId }, "status")).status, "open");
});
