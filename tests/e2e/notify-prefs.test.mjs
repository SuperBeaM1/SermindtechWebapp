import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { api, cleanup, makeUser, row } from "./helpers.mjs";

let user;
before(async () => {
  user = await makeUser("technician");
});
after(cleanup);

const save = (json, u = user) => api("/api/account/notifications", { user: u, json });

test("needs sign-in", async () => {
  assert.equal((await api("/api/account/notifications", { json: { mute: [] } })).status, 401);
});

test("saves which kinds stay off LINE", async () => {
  const r = await save({ mute: ["messages", "payments"] });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual((await row("app_users", { id: user.id }, "line_mute")).line_mute, ["messages", "payments"]);
  assert.equal((await save({ mute: [] })).status, 200);
  assert.deepEqual((await row("app_users", { id: user.id }, "line_mute")).line_mute, []);
});

test("refuses unknown kinds, and the admin kind for non-admins", async () => {
  assert.equal((await save({ mute: ["spam"] })).status, 400);
  assert.equal((await save({ mute: ["admin"] })).status, 400);
});

test("the account page shows the choices", async () => {
  const html = String((await api("/account", { user, method: "GET" })).body);
  assert.ok(html.includes("แชตและข้อความ"));
});
