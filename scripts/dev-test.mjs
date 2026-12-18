// Runs `next dev` on port 3108 against the TEST database only (.env.test.local).
import { spawn } from "node:child_process";
import { localEnvUrl, testDbError } from "./test-guard.mjs";

process.loadEnvFile(".env.test.local");
const err = testDbError(process.env.NEXT_PUBLIC_SUPABASE_URL, localEnvUrl());
if (err) {
  console.error(`dev:test refused: ${err}`);
  process.exit(1);
}
const win = process.platform === "win32";
const child = spawn(win ? "npx.cmd" : "npx", ["next", "dev", "-p", "3108"], { stdio: "inherit", shell: win, env: process.env });
child.on("exit", (code) => process.exit(code ?? 0));
