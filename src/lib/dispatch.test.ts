import { test } from "node:test";
import assert from "node:assert/strict";
import { dispatchRequestErrors, distanceKm, quoteBreakdown, roundPin, travelApplies, travelFee, rankCandidates, roadKm, ROAD_FACTOR, sniffImageExt, missingTechSetup, adminThreadOpen } from "./dispatch.ts";

test("travelFee", () => {
  assert.equal(travelFee(0), 0);
  assert.equal(travelFee(5), 0);
  assert.equal(travelFee(5.1), 7);
  assert.equal(travelFee(9.2), 35);
  assert.equal(travelFee(20), 105);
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
    travelFee: 35,
    total: 535,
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

test("sniffImageExt reads the real file type from its first bytes", () => {
  const bytes = (...b: number[]) => new Uint8Array([...b, ...new Array(12).fill(0)]);
  assert.equal(sniffImageExt(bytes(0xff, 0xd8, 0xff, 0xe0)), ".jpg");
  assert.equal(sniffImageExt(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)), ".png");
  const webp = new Uint8Array(16);
  webp.set([0x52, 0x49, 0x46, 0x46], 0);
  webp.set([0x57, 0x45, 0x42, 0x50], 8);
  assert.equal(sniffImageExt(webp), ".webp");
  assert.equal(sniffImageExt(new TextEncoder().encode("<svg onload=alert(1)>")), null);
  assert.equal(sniffImageExt(new Uint8Array([0xff, 0xd8])), null);
});

test("rankCandidates filters one technician pool per request and sorts by distance", () => {
  const pool = [
    { id: "far", skills: ["คอมพิวเตอร์ / IT"], lat: 7.2, lng: 100.6 },
    { id: "near", skills: ["คอมพิวเตอร์ / IT", "เขียนเว็บ / แอป"], lat: 7.01, lng: 100.47 },
    { id: "nopin", skills: ["คอมพิวเตอร์ / IT"], lat: null, lng: null },
    { id: "web", skills: ["เขียนเว็บ / แอป"], lat: 7.0, lng: 100.46 },
  ];
  const it = rankCandidates(pool, "คอมพิวเตอร์ / IT", { lat: 7.007, lng: 100.468 });
  assert.deepEqual(it.map((c) => c.id), ["near", "far", "nopin"]);
  assert.equal(it[2].km, null);
  assert.ok(it[0].km !== null && it[0].km < 1);
  assert.deepEqual(rankCandidates(pool, "เขียนเว็บ / แอป", { lat: null, lng: null }).map((c) => c.km), [null, null]);
});

test("missingTechSetup lists what a technician still has to add", () => {
  assert.deepEqual(missingTechSetup({ hasPhoto: false, hasPin: false }), ["photo", "pin"]);
  assert.deepEqual(missingTechSetup({ hasPhoto: true, hasPin: false }), ["pin"]);
  assert.deepEqual(missingTechSetup({ hasPhoto: false, hasPin: true }), ["photo"]);
  assert.deepEqual(missingTechSetup({ hasPhoto: true, hasPin: true }), []);
});

test("adminThreadOpen: customer and admin can write only before a technician is assigned", () => {
  for (const s of ["open", "quoted"]) assert.equal(adminThreadOpen(s), true, s);
  for (const s of ["assigned", "completed", "cancelled", "declined"]) assert.equal(adminThreadOpen(s), false, s);
});

test("roadKm estimates road distance as straight-line × 1.3, rounded to 0.1", () => {
  assert.equal(ROAD_FACTOR, 1.3);
  assert.equal(roadKm(10), 13);
  assert.equal(roadKm(3.3), 4.3);
});

test("rankCandidates gives road-estimate km, not straight-line", () => {
  const pool = [{ id: "a", skills: ["x"], lat: 7.0067, lng: 100.4681 }];
  const [c] = rankCandidates(pool, "x", { lat: 7.0086, lng: 100.4983 });
  assert.equal(c.km, roadKm(distanceKm({ lat: 7.0067, lng: 100.4681 }, { lat: 7.0086, lng: 100.4983 })));
});
