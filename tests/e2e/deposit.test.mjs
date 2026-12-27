import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { api, cleanup, db, makeUser, requestForm, row } from "./helpers.mjs";

let customer, tech, admin;
const setPromo = async (date) => {
  const { error } = date
    ? await db.from("platform_settings").upsert({ key: "fee_promo_until", value: date })
    : await db.from("platform_settings").delete().eq("key", "fee_promo_until");
  if (error) throw new Error(error.message);
};

before(async () => {
  customer = await makeUser("customer");
  tech = await makeUser("technician");
  admin = await makeUser("customer", { phone: process.env.E2E_ADMIN_PHONE, first: "แอดมิน" });
});
after(async () => {
  await setPromo(null);
  await cleanup();
});

/** Request → quote 501 labor + 2 km (free) + 300 parts → accept. */
async function acceptedJob() {
  const jobId = (await api("/api/jobs", { user: customer, form: requestForm() })).body.id;
  const q = await api(`/api/admin/requests/${jobId}/quote`, {
    user: admin,
    json: { technicianId: tech.id, source: "manual", servicePrice: 501, travelKm: 2, parts: [{ name: "สายแพ", qty: 1, unitPrice: 300 }] },
  });
  assert.equal(q.status, 200, JSON.stringify(q.body));
  const offer = await row("job_offers", { job_id: jobId, status: "pending" }, "id");
  assert.equal((await api(`/api/offers/${offer.id}/accept`, { user: customer })).status, 200);
  return jobId;
}

test("promo rate is locked at the deposit, even if the promo ends before the balance", async () => {
  await setPromo("2099-12-31");
  const jobId = await acceptedJob();
  assert.equal((await api(`/api/jobs/${jobId}/pay`, { user: customer })).status, 200);
  const dep = await row("payments", { job_id: jobId, transfer: "deposit", kind: "labor" }, "amount, fee, fee_rate");
  // Odd labor 501: the deposit takes the larger half (251).
  assert.deepEqual([dep.amount, dep.fee, Number(dep.fee_rate)], [251, 50, 0.2]);

  await setPromo("2000-01-01");
  assert.equal((await api(`/api/jobs/${jobId}/pay`, { user: customer })).status, 200);
  const bal = await row("payments", { job_id: jobId, transfer: "balance" }, "amount, fee, fee_rate");
  assert.deepEqual([bal.amount, bal.fee, Number(bal.fee_rate)], [250, 50, 0.2]);
});

test("after the promo, a new deposit uses the normal rate", async () => {
  await setPromo("2000-01-01");
  const jobId = await acceptedJob();
  assert.equal((await api(`/api/jobs/${jobId}/pay`, { user: customer })).status, 200);
  const dep = await row("payments", { job_id: jobId, transfer: "deposit", kind: "labor" }, "fee, fee_rate");
  assert.deepEqual([dep.fee, Number(dep.fee_rate)], [75, 0.3]);
});

test("parts money reaches the technician wallet as soon as the deposit is in", async () => {
  await setPromo(null);
  const jobId = await acceptedJob();
  assert.equal((await api(`/api/jobs/${jobId}/pay`, { user: customer })).status, 200);
  const parts = await row("payments", { job_id: jobId, kind: "parts" }, "amount, fee, status");
  assert.deepEqual([parts.amount, parts.fee, parts.status], [300, 0, "released"]);
  const wallet = String((await api("/wallet", { user: tech, method: "GET" })).body);
  assert.ok(wallet.includes("300"), "wallet lists the parts money");
});

test("only an admin can change the promo date, and bad dates are refused", async () => {
  assert.equal((await api("/api/admin/settings", { user: customer, method: "PUT", json: { promoUntil: "2099-01-01" } })).status, 403);
  assert.equal((await api("/api/admin/settings", { user: admin, method: "PUT", json: { promoUntil: "31/03/2027" } })).status, 400);
  assert.equal((await api("/api/admin/settings", { user: admin, method: "PUT", json: { promoUntil: "2027-03-31" } })).status, 200);
  assert.equal((await row("platform_settings", { key: "fee_promo_until" }, "value")).value, "2027-03-31");
  assert.equal((await api("/api/admin/settings", { user: admin, method: "PUT", json: { promoUntil: "" } })).status, 200);
  assert.equal(await row("platform_settings", { key: "fee_promo_until" }, "value"), null);
});
