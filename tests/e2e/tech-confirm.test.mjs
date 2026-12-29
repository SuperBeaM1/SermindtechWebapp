import { test, after } from "node:test";
import assert from "node:assert/strict";
import { api, cleanup, makeUser, requestForm, row, quotes } from "./helpers.mjs";

const admin = await makeUser("customer", { phone: process.env.E2E_ADMIN_PHONE });
const customer = await makeUser("customer");
const tech = await makeUser("technician");
const otherTech = await makeUser("technician");
after(cleanup);

async function quotedJob(price = 400) {
  const jobId = (await api("/api/jobs", { user: customer, form: requestForm() })).body.id;
  const q = await api(`/api/admin/requests/${jobId}/quote`, { user: admin, json: { technicianId: tech.id, source: "manual", servicePrice: price, travelKm: 2 } });
  assert.equal(q.status, 200, JSON.stringify(q.body));
  const offer = await row("job_offers", { job_id: jobId, status: "pending" }, "id, tech_accepted_at");
  return { jobId, offerId: offer.id, offer };
}
const respond = (jobId, user, json) => api(`/api/jobs/${jobId}/tech-response`, { user, json });

test("a new admin quote waits for the technician: the customer cannot take or refuse it yet", async () => {
  const { jobId, offerId, offer } = await quotedJob();
  assert.equal((await row("jobs", { id: jobId }, "status")).status, "open");
  assert.equal(offer.tech_accepted_at, null);
  assert.equal((await api(`/api/offers/${offerId}/accept`, { user: customer })).status, 409);
  assert.equal((await api(`/api/jobs/${jobId}/quote`, { user: customer, method: "DELETE", json: { reason: "แพงไป" } })).status, 409);
});

test("only the picked technician can answer", async () => {
  const { jobId } = await quotedJob();
  assert.equal((await respond(jobId, customer, { accept: true })).status, 403);
  assert.equal((await respond(jobId, otherTech, { accept: true })).status, 409);
  assert.equal((await row("jobs", { id: jobId }, "status")).status, "open");
});

test("technician accepts: the job is quoted and the customer can take it", async () => {
  const { jobId, offerId } = await quotedJob();
  const r = await respond(jobId, tech, { accept: true });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal((await row("jobs", { id: jobId }, "status")).status, "quoted");
  assert.notEqual((await row("job_offers", { id: offerId }, "tech_accepted_at")).tech_accepted_at, null);
  assert.equal((await respond(jobId, tech, { accept: true })).status, 409);
  assert.equal((await api(`/api/offers/${offerId}/accept`, { user: customer })).status, 200);
  assert.equal((await row("jobs", { id: jobId }, "status")).status, "assigned");
});

test("technician declines with a reason: the job goes back to the admin", async () => {
  const { jobId, offerId } = await quotedJob();
  assert.equal((await respond(jobId, tech, { accept: false, reason: "ไม่" })).status, 400);
  const r = await respond(jobId, tech, { accept: false, reason: "ติดงานอื่นทั้งสัปดาห์" });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const job = await row("jobs", { id: jobId }, "status, tech_decline_reason, tech_declined_by");
  assert.deepEqual([job.status, job.tech_decline_reason, job.tech_declined_by], ["open", "ติดงานอื่นทั้งสัปดาห์", tech.id]);
  assert.equal((await row("job_offers", { id: offerId }, "status")).status, "rejected");
  assert.equal((await quotes(jobId)).at(-1).status, "withdrawn");
  assert.equal((await respond(jobId, tech, { accept: true })).status, 409);

  // A new quote clears the decline and waits for its technician again.
  const q = await api(`/api/admin/requests/${jobId}/quote`, { user: admin, json: { technicianId: otherTech.id, source: "manual", servicePrice: 450, travelKm: 2 } });
  assert.equal(q.status, 200, JSON.stringify(q.body));
  const again = await row("jobs", { id: jobId }, "status, tech_decline_reason");
  assert.deepEqual([again.status, again.tech_decline_reason], ["open", null]);
});

test("a re-quote after the technician accepted needs a new answer", async () => {
  const { jobId } = await quotedJob();
  assert.equal((await respond(jobId, tech, { accept: true })).status, 200);
  const q = await api(`/api/admin/requests/${jobId}/quote`, { user: admin, json: { technicianId: tech.id, source: "manual", servicePrice: 600, travelKm: 2 } });
  assert.equal(q.status, 200, JSON.stringify(q.body));
  assert.equal((await row("jobs", { id: jobId }, "status")).status, "open");
  const offer = await row("job_offers", { job_id: jobId, status: "pending" }, "id, tech_accepted_at");
  assert.equal(offer.tech_accepted_at, null);
  assert.equal((await api(`/api/offers/${offer.id}/accept`, { user: customer })).status, 409);
});
