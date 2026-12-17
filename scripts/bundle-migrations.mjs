// Joins every migration into one file to paste into the Supabase SQL Editor of a fresh test project.
// Usage: node scripts/bundle-migrations.mjs  ->  supabase/.temp/all-migrations.sql
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";

const dir = "supabase/migrations";
const files = readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();
const out = files.map((f) => `-- ===== ${f} =====\n${readFileSync(`${dir}/${f}`, "utf8").trim()}\n`).join("\n");
mkdirSync("supabase/.temp", { recursive: true });
writeFileSync("supabase/.temp/all-migrations.sql", out);
console.log(`Wrote supabase/.temp/all-migrations.sql (${files.length} migrations)`);
