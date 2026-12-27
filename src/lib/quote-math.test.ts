import { test } from "node:test";
import assert from "node:assert/strict";
import { catalogItemErrors, formatQuoteNo, formatReceiptNo, isQuoteNo, isReceiptNo, partsErrors, partsTotal, quoteTotals } from "./quote-math.ts";

test("partsTotal sums qty x unit price", () =>
  assert.equal(partsTotal([{ name: "RAM 8GB", qty: 2, unitPrice: 650 }, { name: "SSD", qty: 1, unitPrice: 1200 }]), 2500));

test("fee is labor only: no travel, no parts", () =>
  assert.deepEqual(quoteTotals({ servicePrice: 500, travelFee: 28, parts: [{ name: "SSD", qty: 1, unitPrice: 1200 }] }, 0.2), {
    partsTotal: 1200,
    total: 1728,
    fee: 100,
  }));

test("no parts, normal rate by default", () => assert.deepEqual(quoteTotals({ servicePrice: 450, travelFee: 0, parts: [] }), { partsTotal: 0, total: 450, fee: 135 }));

test("partsErrors accepts valid rows", () => assert.equal(partsErrors([{ name: "SSD", qty: 1, unitPrice: 0 }]), null));

const bad: unknown[] = [
  [{ name: "", qty: 1, unitPrice: 1 }],
  [{ name: "   ", qty: 1, unitPrice: 1 }],
  [{ name: "x", qty: 0, unitPrice: 1 }],
  [{ name: "x", qty: 100, unitPrice: 1 }],
  [{ name: "x", qty: 1, unitPrice: -1 }],
  [{ name: "x", qty: 1, unitPrice: 1.5 }],
  [{ name: "x", qty: 1, unitPrice: 1_000_001 }],
  [{ name: "x".repeat(101), qty: 1, unitPrice: 1 }],
  [null],
  "nope",
  Array(21).fill({ name: "x", qty: 1, unitPrice: 1 }),
];
for (const b of bad) test(`partsErrors refuses ${JSON.stringify(b).slice(0, 40)}`, () => assert.notEqual(partsErrors(b), null));

test("quote number", () => assert.equal(formatQuoteNo(2026, 123), "QT-2026-000123"));

test("catalogItemErrors accepts a valid item", () => assert.equal(catalogItemErrors({ category: "คอมพิวเตอร์ / IT", name: "ลง Windows", price: 450 }), null));
for (const b of [
  { category: "ประปา", name: "ลง Windows", price: 450 },
  { category: "คอมพิวเตอร์ / IT", name: "x", price: 450 },
  { category: "คอมพิวเตอร์ / IT", name: "x".repeat(81), price: 450 },
  { category: "คอมพิวเตอร์ / IT", name: "ลง Windows", price: 99 },
  { category: "คอมพิวเตอร์ / IT", name: "ลง Windows", price: 100_001 },
  { category: "คอมพิวเตอร์ / IT", name: "ลง Windows", price: 450.5 },
])
  test(`catalogItemErrors refuses ${JSON.stringify(b).slice(0, 50)}`, () => assert.notEqual(catalogItemErrors(b), null));

test("quote number keeps every digit past 999,999", () => assert.equal(formatQuoteNo(2026, 1_234_567), "QT-2026-1234567"));
test("isQuoteNo", () => {
  for (const ok of ["QT-2026-000123", "QT-2026-1234567"]) assert.equal(isQuoteNo(ok), true);
  for (const bad of ["QT-2026-12345", "QT-26-000123", "qt-2026-000123", "QT-2026-000123x", ""]) assert.equal(isQuoteNo(bad), false);
});

test("formatReceiptNo pads to 6 digits and keeps longer numbers", () => {
  assert.equal(formatReceiptNo(2026, 45), "RC-2026-000045");
  assert.equal(formatReceiptNo(2026, 1_234_567), "RC-2026-1234567");
});
test("isReceiptNo", () => {
  for (const ok of ["RC-2026-000045", "RC-2026-1234567"]) assert.equal(isReceiptNo(ok), true);
  for (const bad of ["RC-2026-12345", "QT-2026-000045", "rc-2026-000045", ""]) assert.equal(isReceiptNo(bad), false);
});
