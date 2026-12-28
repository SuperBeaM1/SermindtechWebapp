import { test } from "node:test";
import assert from "node:assert/strict";
import { lineAllowed, sanitizeMute } from "./notify-kinds.ts";

test("sanitizeMute keeps known kinds once, in a fixed order", () => {
  assert.deepEqual(sanitizeMute(["payments", "messages", "messages"]), ["messages", "payments"]);
});

test("sanitizeMute rejects unknown kinds and non-arrays", () => {
  assert.equal(sanitizeMute(["messages", "spam"]), null);
  assert.equal(sanitizeMute("messages"), null);
  assert.deepEqual(sanitizeMute([]), []);
});

test("lineAllowed is false only for a muted kind", () => {
  assert.equal(lineAllowed(["messages"], "messages"), false);
  assert.equal(lineAllowed(["messages"], "jobs"), true);
  assert.equal(lineAllowed(undefined, "payments"), true);
});
