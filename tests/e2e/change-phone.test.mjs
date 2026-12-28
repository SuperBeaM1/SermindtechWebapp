import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { randomInt } from "node:crypto";
import { BASE, api, cleanup, db, makeUser, row } from "./helpers.mjs";

const fake = () => `08999${String(randomInt(0, 100000)).padStart(5, "0")}`;
let user, other, admin;
const PASSWORD = "Abcd1234";

before(async () => {
  user = await makeUser("technician");
  other = await makeUser("customer");
  admin = await makeUser("customer", { phone: process.env.E2E_ADMIN_PHONE, first: "แอดมิน" });
  // A known password: set it through the account API like the user would.
  for (const u of [user, admin]) assert.equal((await api("/api/account/password", { user: u, json: { password: PASSWORD } })).status, 200);
});
after(cleanup);

const change = (u, json) => api("/api/account/phone", { user: u, json });

test("needs sign-in", async () => {
  assert.equal((await api("/api/account/phone", { json: { phone: fake(), password: PASSWORD } })).status, 401);
});

test("refuses a wrong password, a bad number, the same number and a number in use", async () => {
  assert.equal((await change(user, { phone: fake(), password: "Wrong9999" })).status, 400);
  assert.equal((await change(user, { phone: "12345", password: PASSWORD })).status, 400);
  assert.equal((await change(user, { phone: user.phone, password: PASSWORD })).status, 400);
  assert.equal((await change(user, { phone: other.phone, password: PASSWORD })).status, 409);
});

test("an admin number can never be taken, and an admin cannot move off theirs", async () => {
  await db.from("app_users").delete().eq("id", admin.id);
  assert.equal((await change(user, { phone: process.env.E2E_ADMIN_PHONE, password: PASSWORD })).status, 403);
  admin = await makeUser("customer", { phone: process.env.E2E_ADMIN_PHONE, first: "แอดมิน" });
  assert.equal((await api("/api/account/password", { user: admin, json: { password: PASSWORD } })).status, 200);
  assert.equal((await change(admin, { phone: fake(), password: PASSWORD })).status, 403);
});

test("changes the number; login works with the new one only", async () => {
  const next = fake();
  const r = await change(user, { phone: next, password: PASSWORD });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal((await row("app_users", { id: user.id }, "phone")).phone, next);
  const login = (phone) => fetch(`${BASE}/api/auth/login`, {
    method: "POST", headers: { origin: BASE, "content-type": "application/json" }, body: JSON.stringify({ phone, password: PASSWORD }),
  });
  assert.equal((await login(next)).status, 200);
  assert.notEqual((await login(user.phone)).status, 200);
});
