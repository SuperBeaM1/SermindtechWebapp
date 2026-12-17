import { test } from "node:test";
import assert from "node:assert/strict";
import { testDbError } from "./test-guard.mjs";

test("refuses a missing URL", () => assert.match(testDbError(""), /missing/));
test("refuses the production project", () => assert.match(testDbError("https://hkuafaduvgkpbpsupcdf.supabase.co"), /production/));
test("refuses the URL from .env.local", () =>
  assert.match(testDbError("https://abc.supabase.co", "https://abc.supabase.co"), /\.env\.local/));
test("accepts another project", () => assert.equal(testDbError("https://testref123.supabase.co", "https://other.supabase.co"), null));
