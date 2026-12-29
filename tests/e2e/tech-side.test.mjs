import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { api, cleanup, db, makeUser, requestForm, row, techAccept } from "./helpers.mjs";

let customer, tech, admin, jobId;

before(async () => {
  customer = await makeUser("customer");
  tech = await makeUser("technician", { first: "ช่างสี่" });
  admin = await makeUser("customer", { phone: process.env.E2E_ADMIN_PHONE, first: "แอดมิน" });
  await db.from("technician_profiles").update({ bio: "ประวัติลับเฉพาะ" }).eq("user_id", tech.id);
  // One finished, reviewed job: 500 labor, 2 km (free travel), 300 parts.
  jobId = (await api("/api/jobs", { user: customer, form: requestForm() })).body.id;
  const q = await api(`/api/admin/requests/${jobId}/quote`, {
    user: admin,
    json: { technicianId: tech.id, source: "manual", servicePrice: 500, travelKm: 2, parts: [{ name: "สายแพ", qty: 1, unitPrice: 300 }] },
  });
  assert.equal(q.status, 200, JSON.stringify(q.body));
  await techAccept(jobId, tech);
  const offer = await row("job_offers", { job_id: jobId, status: "pending" }, "id");
  assert.equal((await api(`/api/offers/${offer.id}/accept`, { user: customer })).status, 200);
  assert.equal((await api(`/api/jobs/${jobId}/pay`, { user: customer })).status, 200);
  assert.equal((await api(`/api/jobs/${jobId}/pay`, { user: customer })).status, 200);
  assert.equal((await api(`/api/jobs/${jobId}/status`, { user: customer, json: { to: "completed" } })).status, 200);
  assert.equal((await api(`/api/jobs/${jobId}/review`, { user: customer, json: { rating: 5, comment: "งานเรียบร้อยมาก" } })).status, 200);
});
after(cleanup);

test("customers see only photo, name, job categories and reviews on a technician profile", async () => {
  const html = String((await api(`/technicians/${tech.id}`, { user: customer, method: "GET" })).body);
  for (const shown of ["ช่างสี่", "คอมพิวเตอร์ / IT", "งานเรียบร้อยมาก"]) assert.ok(html.includes(shown), `shows ${shown}`);
  for (const hidden of ["วิทยาลัยทดสอบ", "ประวัติลับเฉพาะ", tech.phone, "ใบรับรอง", "ปวส."]) assert.ok(!html.includes(hidden), `hides ${hidden}`);
});

test("monthly income report sums the year's released money; parts stay with the center", async () => {
  const html = String((await api("/wallet/income", { user: tech, method: "GET" })).body);
  // Service 250+250 labor (travel free) = 500, center share 30% of labor = 150, net 350. Parts 300 are not the technician's.
  for (const n of ["500", "-150", "350"]) assert.ok(html.includes(`>${n}<`), `has ${n}`);
  assert.ok(!html.includes(">650<"));
  assert.ok(html.includes("50 ทวิ"));
});

test("a past year with no money shows the empty note", async () => {
  const html = String((await api("/wallet/income?year=2026", { user: tech, method: "GET" })).body);
  const y = new Date().getFullYear();
  if (y > 2026) assert.ok(html.includes("ยังไม่มีรายได้ที่โอนให้คุณในปีนี้"));
  else assert.ok(html.includes(">350<"));
});

test("customers cannot open the income report", async () => {
  const r = await api("/wallet/income", { user: customer, method: "GET" });
  assert.ok(!String(r.body).includes("รายงานรายได้รายเดือน</h1>"));
});
