// Starts the app against the TEST database and runs tests/e2e. Never touches production.
// Local: npm run test:e2e (reads .env.test.local).  CI: env comes from GitHub secrets.
import { spawn, spawnSync } from "node:child_process";
import { randomInt } from "node:crypto";
import { localEnvUrl, testDbError } from "./test-guard.mjs";

const err = testDbError(process.env.NEXT_PUBLIC_SUPABASE_URL, localEnvUrl());
if (err) {
  console.error(`e2e refused: ${err}`);
  process.exit(1);
}
for (const k of ["SUPABASE_SECRET_KEY", "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"])
  if (!process.env[k]) {
    console.error(`e2e refused: ${k} is missing.`);
    process.exit(1);
  }

const PORT = Number(process.env.E2E_PORT ?? 3108);
const BASE = `http://localhost:${PORT}`;
const ADMIN_PHONE = `08999${String(randomInt(0, 100000)).padStart(5, "0")}`;
const env = {
  ...process.env,
  // Values set here win over .env.local, so a local key can never leak in.
  SESSION_SECRET: process.env.SESSION_SECRET || "e2e-session-secret",
  ADMIN_PHONES: ADMIN_PHONE,
  PAYMENT_MODE: "simulated",
  EMAIL_TEST_MODE: "1",
  RESEND_API_KEY: "",
  LINE_CHANNEL_ACCESS_TOKEN: "",
  LINE_CHANNEL_SECRET: "",
  EASYSLIP_API_KEY: "",
  E2E_BASE: BASE,
  E2E_ADMIN_PHONE: ADMIN_PHONE,
};

const cmd = process.env.E2E_BUILT === "1" ? ["start", "-p", String(PORT)] : ["dev", "-p", String(PORT)];
const win = process.platform === "win32";
const server = spawn(win ? "npx.cmd" : "npx", ["next", ...cmd], { env, stdio: ["ignore", "pipe", "pipe"], shell: win, detached: !win });
let log = "";
server.stdout.on("data", (d) => (log += d));
server.stderr.on("data", (d) => (log += d));

function stop() {
  if (server.exitCode !== null) return;
  if (win) spawnSync("taskkill", ["/PID", String(server.pid), "/T", "/F"]);
  else process.kill(-server.pid, "SIGTERM");
}
process.on("exit", stop);

async function waitUp() {
  for (let i = 0; i < 180; i++) {
    if (server.exitCode !== null) throw new Error(`server exited early:\n${log.slice(-2000)}`);
    try {
      if ((await fetch(`${BASE}/robots.txt`)).ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error(`server did not start in 180 s:\n${log.slice(-2000)}`);
}

// `npm run test:e2e -- tests/e2e/quotes.test.mjs` runs only the files given; no files means all of them.
const files = process.argv.slice(2).length ? process.argv.slice(2) : ["tests/e2e/*.test.mjs"];
let code = 1;
try {
  await waitUp();
  code = spawnSync(process.execPath, ["--test", "--test-concurrency=1", ...files], { env, stdio: "inherit" }).status ?? 1;
} catch (e) {
  console.error(e.message);
} finally {
  stop();
}
if (code !== 0) console.error(`\nServer log (last 3000 chars):\n${log.slice(-3000)}`);
process.exit(code);
