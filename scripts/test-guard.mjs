// Refuses to run tests unless the env points at the test database, never production.
import { existsSync, readFileSync } from "node:fs";

export const PROD_REF = "hkuafaduvgkpbpsupcdf";

/** Returns an error message, or null when `url` is safe to test against. */
export function testDbError(url, prodUrl = "") {
  if (!url) return "NEXT_PUBLIC_SUPABASE_URL is missing. Put the test project keys in .env.test.local.";
  if (url.includes(PROD_REF)) return "NEXT_PUBLIC_SUPABASE_URL points at the production database. Use the test project.";
  if (prodUrl && url.trim() === prodUrl.trim()) return "Test URL equals the URL in .env.local. Use the test project.";
  return null;
}

/** The Supabase URL in .env.local, if that file exists. */
export function localEnvUrl() {
  if (!existsSync(".env.local")) return "";
  const m = readFileSync(".env.local", "utf8").match(/^NEXT_PUBLIC_SUPABASE_URL=(.*)$/m);
  return m ? m[1].replace(/^["']|["']$/g, "") : "";
}
