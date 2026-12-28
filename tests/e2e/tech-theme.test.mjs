import { after, test } from "node:test";
import assert from "node:assert/strict";
import { api, cleanup, makeUser } from "./helpers.mjs";

after(cleanup);

test("technicians get the dark theme on signed-in pages; customers do not", async () => {
  const tech = await makeUser("technician");
  const customer = await makeUser("customer");
  assert.ok(String((await api("/dashboard", { user: tech, method: "GET" })).body).includes("theme-tech"));
  assert.ok(!String((await api("/dashboard", { user: customer, method: "GET" })).body).includes("theme-tech"));
});
