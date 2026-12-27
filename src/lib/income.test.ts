import { test } from "node:test";
import assert from "node:assert/strict";
import { monthKey, monthlyIncome, yearBounds } from "./income.ts";

test("monthKey uses Bangkok time, so 31 Jan 20:00 UTC is February", () => {
  assert.equal(monthKey("2026-01-31T16:59:00Z"), "2026-01");
  assert.equal(monthKey("2026-01-31T17:00:00Z"), "2026-02");
});

test("yearBounds covers 1 Jan to 1 Jan next year in Bangkok time", () => {
  assert.deepEqual(yearBounds(2026), { from: "2025-12-31T17:00:00.000Z", to: "2026-12-31T17:00:00.000Z" });
});

test("monthlyIncome splits service from parts, nets the center fee, counts jobs once", () => {
  const rows = [
    { jobId: "a", kind: "labor", amount: 285, fee: 75, releasedAt: "2026-03-02T03:00:00Z" },
    { jobId: "a", kind: "parts", amount: 1200, fee: 0, releasedAt: "2026-03-02T03:00:00Z" },
    { jobId: "a", kind: "labor", amount: 250, fee: 75, releasedAt: "2026-03-05T03:00:00Z" },
    { jobId: "b", kind: "labor", amount: 500, fee: 50, releasedAt: "2026-04-01T03:00:00Z" },
  ];
  assert.deepEqual(monthlyIncome(rows), [
    { month: "2026-04", jobs: 1, service: 500, parts: 0, fee: 50, net: 450 },
    { month: "2026-03", jobs: 1, service: 535, parts: 1200, fee: 150, net: 1585 },
  ]);
});

test("monthlyIncome of no rows is empty", () => {
  assert.deepEqual(monthlyIncome([]), []);
});
