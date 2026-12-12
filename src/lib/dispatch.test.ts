import { test } from "node:test";
import assert from "node:assert/strict";
import { dispatchRequestErrors, distanceKm, quoteBreakdown, roundPin, travelApplies, travelFee } from "./dispatch.ts";

test("travelFee", () => {
  assert.equal(travelFee(0), 0);
  assert.equal(travelFee(6), 0);
  assert.equal(travelFee(6.1), 7);
  assert.equal(travelFee(9.2), 28);
  assert.equal(travelFee(20), 98);
});

test("distanceKm two Hat Yai points ≈ 3.3 km", () => {
  const d = distanceKm({ lat: 7.0067, lng: 100.4681 }, { lat: 7.0086, lng: 100.4983 });
  assert.ok(d > 3 && d < 4, String(d));
});

test("travelApplies", () => {
  const R = ["เขียนเว็บ / แอป"];
  assert.equal(travelApplies("onsite", "คอมพิวเตอร์ / IT", R), true);
  assert.equal(travelApplies("pickup", "คอมพิวเตอร์ / IT", R), true);
  assert.equal(travelApplies("dropoff", "คอมพิวเตอร์ / IT", R), false);
  assert.equal(travelApplies("onsite", "เขียนเว็บ / แอป", R), false);
});

test("quoteBreakdown", () => {
  assert.deepEqual(quoteBreakdown({ servicePrice: 500, travelKm: 9.2, travelApplies: true }), {
    ok: true,
    servicePrice: 500,
    travelKm: 9.2,
    travelFee: 28,
    total: 528,
  });
  assert.deepEqual(quoteBreakdown({ servicePrice: 500, travelKm: 12, travelApplies: false }), {
    ok: true,
    servicePrice: 500,
    travelKm: null,
    travelFee: 0,
    total: 500,
  });
  assert.equal(quoteBreakdown({ servicePrice: 500, travelKm: null, travelApplies: true }).ok, false);
  assert.equal(quoteBreakdown({ servicePrice: 99, travelKm: 1, travelApplies: true }).ok, false);
  assert.equal(quoteBreakdown({ servicePrice: 100_001, travelKm: 1, travelApplies: true }).ok, false);
  assert.equal(quoteBreakdown({ servicePrice: 500.5, travelKm: 1, travelApplies: true }).ok, false);
  assert.equal(quoteBreakdown({ servicePrice: 500, travelKm: -1, travelApplies: true }).ok, false);
});

test("dispatchRequestErrors", () => {
  const base = { category: "คอมพิวเตอร์ / IT", handover: "onsite", lat: 7, contactPref: "chat", callTime: "", remote: ["เขียนเว็บ / แอป"] };
  assert.deepEqual(dispatchRequestErrors(base), {});
  assert.equal(dispatchRequestErrors({ ...base, category: "ประปา" }).category, "ตอนนี้เปิดรับเฉพาะงานคอมพิวเตอร์ / IT และเขียนเว็บ / แอป");
  assert.equal(dispatchRequestErrors({ ...base, lat: null }).lat, "กรุณาปักหมุดตำแหน่ง เพื่อคำนวณค่าเดินทาง");
  assert.deepEqual(dispatchRequestErrors({ ...base, handover: "dropoff", lat: null }), {});
  assert.equal(dispatchRequestErrors({ ...base, contactPref: "fax" }).contactPref, "เลือกช่องทางที่สะดวก");
  assert.equal(dispatchRequestErrors({ ...base, contactPref: "call", callTime: "x".repeat(61) }).callTime, "ไม่เกิน 60 ตัวอักษร");
});

test("roundPin", () => assert.equal(roundPin(7.006789), 7.007));
