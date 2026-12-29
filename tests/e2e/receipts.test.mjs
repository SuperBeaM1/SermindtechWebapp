import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { api, cleanup, db, makeUser, quotes, requestForm, row, techAccept } from "./helpers.mjs";

let customer, tech, admin;
before(async () => {
  customer = await makeUser("customer");
  tech = await makeUser("technician");
  admin = await makeUser("customer", { phone: process.env.E2E_ADMIN_PHONE, first: "แอดมิน" });
});
after(cleanup);

const SSD = { name: "SSD 512GB", qty: 1, unitPrice: 1200 };

let lastPay;

/** Request → quote (500 + 2 km + SSD) → accept → pay. Returns the job id. */
async function paidJob() {
  const jobId = (await api("/api/jobs", { user: customer, form: requestForm() })).body.id;
  const q = await api(`/api/admin/requests/${jobId}/quote`, {
    user: admin,
    json: { technicianId: tech.id, source: "manual", servicePrice: 500, travelKm: 2, parts: [SSD] },
  });
  assert.equal(q.status, 200, JSON.stringify(q.body));
  await techAccept(jobId, tech);
  const offer = await row("job_offers", { job_id: jobId, status: "pending" }, "id");
  assert.equal((await api(`/api/offers/${offer.id}/accept`, { user: customer })).status, 200);
  const pay = await api(`/api/jobs/${jobId}/pay`, { user: customer });
  assert.equal(pay.status, 200, JSON.stringify(pay.body));
  lastPay = pay.body;
  return jobId;
}
const seq = (no) => Number(no.split("-")[2]);

test("payment issues a receipt number", async () => {
  const jobId = await paidJob();
  const p = await row("payments", { job_id: jobId, kind: "labor" }, "receipt_no, quote_id");
  assert.match(p.receipt_no, /^RC-\d{4}-\d{6,}$/);
  const [v1] = await quotes(jobId);
  assert.equal(p.quote_id, v1.id);
});

test("receipt numbers increase", async () => {
  const a = (await row("payments", { job_id: await paidJob(), kind: "labor" }, "receipt_no")).receipt_no;
  const b = (await row("payments", { job_id: await paidJob(), kind: "labor" }, "receipt_no")).receipt_no;
  assert.ok(seq(b) > seq(a), `${b} should follow ${a}`);
});

test("refund stamps refunded_at", async () => {
  const jobId = await paidJob();
  const d = await api(`/api/jobs/${jobId}/dispute`, { user: customer, json: { reason: "ช่างไม่มาตามนัดและติดต่อไม่ได้เลย" } });
  assert.equal(d.status, 200, JSON.stringify(d.body));
  const r = await api(`/api/admin/disputes/${jobId}`, { user: admin, json: { decision: "refund", note: "คืนเงิน" } });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const p = await row("payments", { job_id: jobId, kind: "labor" }, "status, refunded_at");
  assert.equal(p.status, "refunded");
  assert.ok(p.refunded_at);
  // The center had not bought the parts yet, so the parts money is refunded too.
  assert.equal((await row("payments", { job_id: jobId, kind: "parts" }, "status")).status, "refunded");
});

const page = async (jobId, user) => {
  const no = (await row("payments", { job_id: jobId, kind: "labor" }, "receipt_no")).receipt_no;
  return { no, html: String((await api(`/jobs/${jobId}/receipts/${no}`, { user, method: "GET" })).body) };
};

test("customer sees the receipt", async () => {
  const jobId = await paidJob();
  const { no, html } = await page(jobId, customer);
  const [v1] = await quotes(jobId);
  // Deposit receipt: 250 labor half + free travel + 1,200 parts = 1,450.
  for (const s of [no, "ชำระแล้ว", "1,450", v1.quote_no, "SSD 512GB", "มัดจำ"]) assert.ok(html.includes(s), `receipt shows ${s}`);
});

test("only customer and admin can see the receipt", async () => {
  const jobId = await paidJob();
  const other = await makeUser("customer");
  for (const u of [other, tech]) {
    const { html } = await page(jobId, u);
    assert.ok(!html.includes("SSD 512GB") && !html.includes("1,450"), "no receipt content for others");
  }
  assert.ok((await page(jobId, admin)).html.includes("SSD 512GB"));
});

test("refunded receipt says so", async () => {
  const jobId = await paidJob();
  await api(`/api/jobs/${jobId}/dispute`, { user: customer, json: { reason: "ช่างไม่มาตามนัดและติดต่อไม่ได้เลย" } });
  await api(`/api/admin/disputes/${jobId}`, { user: admin, json: { decision: "refund", note: "คืนเงิน" } });
  assert.ok((await page(jobId, customer)).html.includes("คืนเงินแล้ว"));
});

test("customer is told payment succeeded", async () => {
  const jobId = await paidJob();
  const { no } = await page(jobId, customer);
  const n = await row("notifications", { user_id: customer.id, href: `/jobs/${jobId}/receipts/${no}` }, "title");
  assert.equal(n.title, "จ่ายมัดจำสำเร็จ");
});

test("receipt without a quote shows one service line", async () => {
  const jobId = await paidJob();
  await db.from("payments").update({ quote_id: null }).eq("job_id", jobId);
  const { html } = await page(jobId, customer);
  assert.ok(html.includes("ค่าบริการ") && html.includes("1,450") && !html.includes("SSD 512GB"));
});

test("receipt shows the slip while the admin's approval is still being saved", async () => {
  const jobId = await paidJob();
  // decideSlip pays first and marks the slip verified right after: the slip is still pending_review in between.
  const { error } = await db.from("payment_slips").insert({
    job_id: jobId, customer_id: customer.id, amount: 1450, transfer: "deposit", trans_ref: `E2E${Date.now()}`, status: "pending_review", storage_path: "e2e/none.jpg",
  });
  assert.equal(error, null);
  const { html } = await page(jobId, customer);
  assert.ok(html.includes("โอนเงิน (ตรวจสลิปแล้ว)") && !html.includes("ชำระแบบจำลอง"), "real transfer must not read as simulated");
});

test("payment returns its receipt number", async () => {
  const jobId = await paidJob();
  assert.equal(lastPay.receiptNo, (await row("payments", { job_id: jobId, kind: "labor" }, "receipt_no")).receipt_no);
});

test("document year follows Thai time", async () => {
  // 2026-12-31 18:00 UTC is 2027-01-01 01:00 in Bangkok.
  const { data, error } = await db.rpc("th_year", { p_at: "2026-12-31T18:00:00Z" });
  assert.equal(error, null);
  assert.equal(data, 2027);
  const r = await db.rpc("next_receipt_no", { p_at: "2026-12-31T18:00:00Z" });
  assert.match(r.data, /^RC-2027-/);
});
