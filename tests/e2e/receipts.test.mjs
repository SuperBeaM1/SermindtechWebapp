import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { api, cleanup, makeUser, quotes, requestForm, row } from "./helpers.mjs";

let customer, tech, admin;
before(async () => {
  customer = await makeUser("customer");
  tech = await makeUser("technician");
  admin = await makeUser("customer", { phone: process.env.E2E_ADMIN_PHONE, first: "แอดมิน" });
});
after(cleanup);

const SSD = { name: "SSD 512GB", qty: 1, unitPrice: 1200 };

/** Request → quote (500 + 2 km + SSD) → accept → pay. Returns the job id. */
async function paidJob() {
  const jobId = (await api("/api/jobs", { user: customer, form: requestForm() })).body.id;
  const q = await api(`/api/admin/requests/${jobId}/quote`, {
    user: admin,
    json: { technicianId: tech.id, source: "manual", servicePrice: 500, travelKm: 2, parts: [SSD] },
  });
  assert.equal(q.status, 200, JSON.stringify(q.body));
  const offer = await row("job_offers", { job_id: jobId, status: "pending" }, "id");
  assert.equal((await api(`/api/offers/${offer.id}/accept`, { user: customer })).status, 200);
  const pay = await api(`/api/jobs/${jobId}/pay`, { user: customer });
  assert.equal(pay.status, 200, JSON.stringify(pay.body));
  return jobId;
}
const seq = (no) => Number(no.split("-")[2]);

test("payment issues a receipt number", async () => {
  const jobId = await paidJob();
  const p = await row("payments", { job_id: jobId }, "receipt_no, quote_id");
  assert.match(p.receipt_no, /^RC-\d{4}-\d{6,}$/);
  const [v1] = await quotes(jobId);
  assert.equal(p.quote_id, v1.id);
});

test("receipt numbers increase", async () => {
  const a = (await row("payments", { job_id: await paidJob() }, "receipt_no")).receipt_no;
  const b = (await row("payments", { job_id: await paidJob() }, "receipt_no")).receipt_no;
  assert.ok(seq(b) > seq(a), `${b} should follow ${a}`);
});

test("refund stamps refunded_at", async () => {
  const jobId = await paidJob();
  const d = await api(`/api/jobs/${jobId}/dispute`, { user: customer, json: { reason: "ช่างไม่มาตามนัดและติดต่อไม่ได้เลย" } });
  assert.equal(d.status, 200, JSON.stringify(d.body));
  const r = await api(`/api/admin/disputes/${jobId}`, { user: admin, json: { decision: "refund", note: "คืนเงิน" } });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const p = await row("payments", { job_id: jobId }, "status, refunded_at");
  assert.equal(p.status, "refunded");
  assert.ok(p.refunded_at);
});
