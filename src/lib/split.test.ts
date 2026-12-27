import { test } from "node:test";
import assert from "node:assert/strict";
import { CENTER_RATE, CENTER_RATE_PROMO, centerFee, centerRate, splitDue } from "./split.ts";

test("deposit is half the labor plus full travel and parts", () => {
  assert.deepEqual(splitDue({ price: 1735, travelFee: 35, partsTotal: 1200 }), {
    labor: 500,
    depositLabor: 250,
    deposit: 1485,
    balance: 250,
  });
});

test("odd labor rounds the deposit half up", () => {
  const s = splitDue({ price: 501, travelFee: 0, partsTotal: 0 });
  assert.equal(s.depositLabor, 251);
  assert.equal(s.balance, 250);
});

test("promo rate until the end of the promo day in Bangkok, then the normal rate", () => {
  assert.equal(CENTER_RATE_PROMO, 0.2);
  assert.equal(CENTER_RATE, 0.3);
  // 2027-03-31 23:59 Bangkok = 16:59 UTC.
  assert.equal(centerRate(Date.parse("2027-03-31T16:59:00Z"), "2027-03-31"), 0.2);
  assert.equal(centerRate(Date.parse("2027-03-31T17:00:00Z"), "2027-03-31"), 0.3);
  assert.equal(centerRate(Date.now(), null), 0.3);
  assert.equal(centerRate(Date.now(), "not-a-date"), 0.3);
});

test("center fee is a whole-baht share of labor", () => {
  assert.equal(centerFee(500, 0.2), 100);
  assert.equal(centerFee(251, 0.3), 75);
});
