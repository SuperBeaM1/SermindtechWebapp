import { test } from "node:test";
import assert from "node:assert/strict";
import { RESPONSE_TARGET_MIN, responseState, validateConsult } from "./consult.ts";

const ok = { name: "สมชาย", phone: "089-999-0001", category: "คอมพิวเตอร์ / IT", description: "เปิดเครื่องไม่ติด" };

test("valid consult is cleaned", () => {
  const r = validateConsult({ ...ok, name: "  สมชาย  " });
  assert.deepEqual(r.errors, {});
  assert.deepEqual(r.value, { name: "สมชาย", phone: "0899990001", category: "คอมพิวเตอร์ / IT", description: "เปิดเครื่องไม่ติด" });
});

test("consult rejects bad phone, closed category, empty fields", () => {
  const r = validateConsult({ name: "", phone: "12345", category: "ประปา", description: "สั้น" });
  assert.deepEqual(Object.keys(r.errors).sort(), ["category", "description", "name", "phone"]);
  assert.equal(r.value, null);
});

test("consult rejects non-string input", () => {
  assert.equal(validateConsult({ name: 1, phone: null }).value, null);
});

test("response target is 3 minutes", () => {
  assert.equal(RESPONSE_TARGET_MIN, 3);
});

test("waiting request turns late after 3 minutes", () => {
  const created = "2026-12-27T10:00:00Z";
  assert.deepEqual(responseState(created, null, Date.parse("2026-12-27T10:02:59Z")), { done: false, minutes: 2, late: false });
  assert.deepEqual(responseState(created, null, Date.parse("2026-12-27T10:03:01Z")), { done: false, minutes: 3, late: true });
});

test("answered request keeps its response time", () => {
  const s = responseState("2026-12-27T10:00:00Z", "2026-12-27T10:05:00Z", Date.parse("2026-12-27T12:00:00Z"));
  assert.deepEqual(s, { done: true, minutes: 5, late: true });
  assert.equal(responseState("2026-12-27T10:00:00Z", "2026-12-27T10:01:00Z", 0).late, false);
});
