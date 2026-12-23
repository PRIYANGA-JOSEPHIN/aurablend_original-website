#!/usr/bin/env node
/* AuraBlend — one command to set everything up and run it.
   Run this from VS Code's terminal, in the project's root folder:
       npm start
   The first time, it will ask you to paste a free Neon Postgres database link.
   Every time after that, it just starts the website and gives you a link. */

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const readline = require("readline");
const { spawnSync, spawn } = require("child_process");

const ROOT = __dirname;
const BACKEND = path.join(ROOT, "backend");
const ENV_PATH = path.join(BACKEND, ".env");
const ENV_EXAMPLE = path.join(BACKEND, ".env.example");

const line = () => console.log("—".repeat(60));
const ask = (q) =>
  new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    rl.question(q, (a) => { rl.close(); resolve(a.trim()); });
  });

function readEnv() {
  if (!fs.existsSync(ENV_PATH)) return {};
  const out = {};
  for (const l of fs.readFileSync(ENV_PATH, "utf8").split("\n")) {
    const m = l.match(/^([A-Z_][A-Z0-9_]*)=(.*)$/);
    if (m) out[m[1]] = m[2].replace(/^"(.*)"$/, "$1");
  }
  return out;
}

function writeEnv(vars) {
  const lines = Object.entries(vars).map(([k, v]) => `${k}=${v == null ? "" : v}`);
  fs.writeFileSync(ENV_PATH, lines.join("\n") + "\n");
}

function run(cmd, args, cwd) {
  console.log("\n$ " + cmd + " " + args.join(" "));
  const r = spawnSync(cmd, args, { cwd, stdio: "inherit", shell: process.platform === "win32" });
  if (r.status !== 0) {
    console.error(`\n✗ "${cmd} ${args.join(" ")}" failed (exit code ${r.status}). See the error above.`);
    process.exit(1);
  }
}

async function main() {
  line();
  console.log("AuraBlend — setting things up");
  line();

  if (!fs.existsSync(BACKEND)) {
    console.error("✗ Can't find the backend/ folder. Run this from the project's root folder.");
    process.exit(1);
  }

  if (!fs.existsSync(ENV_PATH)) {
    fs.copyFileSync(ENV_EXAMPLE, ENV_PATH);
  }
  let env = readEnv();

  // auto-fill the things the user never has to think about
  let changed = false;
  if (!env.JWT_SECRET || env.JWT_SECRET.length < 32) { env.JWT_SECRET = crypto.randomBytes(48).toString("hex"); changed = true; }
  if (!env.SEED_ADMIN_EMAIL) { env.SEED_ADMIN_EMAIL = "admin@aurablend.local"; changed = true; }
  if (!env.SEED_ADMIN_PASSWORD) { env.SEED_ADMIN_PASSWORD = "Aura@" + crypto.randomBytes(4).toString("hex"); changed = true; }
  if (!env.SEED_ADMIN_USERNAME) { env.SEED_ADMIN_USERNAME = "admin"; changed = true; }
  if (!env.SEED_ADMIN_NAME) { env.SEED_ADMIN_NAME = "AuraBlend Admin"; changed = true; }
  if (!env.PORT) { env.PORT = "5000"; changed = true; }
  if (!env.OPEN_BROWSER) { env.OPEN_BROWSER = "true"; changed = true; }
  if (!env.NODE_ENV) { env.NODE_ENV = "development"; changed = true; }
  if (changed) writeEnv(env);

  // the one thing that genuinely needs a human: a database link
  if (!env.DATABASE_URL || !env.DATABASE_URL.trim() || env.DATABASE_URL.includes("USER:PASSWORD")) {
    line();
    console.log("One-time step: this website needs a free database.\n");
    console.log("1. Open https://neon.tech in your browser and sign up (free).");
    console.log("2. Create a project (any name, any region close to you).");
    console.log("3. On the project dashboard, open \"Connection string\".");
    console.log("4. Copy the POOLED connection string (the one with \"-pooler\" in it).");
    console.log("5. Paste it below and press Enter.\n");
    line();
    const pooled = await ask("Paste the POOLED Neon connection string here: \n> ");
    const direct = await ask("\nNow paste the DIRECT (non-pooled) connection string (same page, toggle off \"Pooled connection\"): \n> ");
    env.DATABASE_URL = pooled;
    env.DIRECT_URL = direct || pooled.replace("-pooler", "");
    writeEnv(env);
    console.log("\nSaved to backend/.env — you won't be asked again.\n");
  }

  // install + prepare the database (safe to run every time)
  if (!fs.existsSync(path.join(BACKEND, "node_modules", "compression"))) {
    console.log("\nInstalling backend packages (first run only, takes a minute)...");
    run("npm", ["install"], BACKEND);
  }
  console.log("\nPreparing the database...");
  run("npx", ["prisma", "generate"], BACKEND);
  run("npx", ["prisma", "migrate", "deploy"], BACKEND);
  console.log("\nAdding the starter products + admin login...");
  run("npm", ["run", "db:seed"], BACKEND);

  line();
  console.log("Admin login  → username:", env.SEED_ADMIN_USERNAME, " password:", env.SEED_ADMIN_PASSWORD);
  console.log("(saved in backend/.env — change it anytime from the admin Settings page)");
  line();
  console.log("Starting the website...\n");

  const server = spawn("node", ["server.js"], { cwd: BACKEND, stdio: "inherit", shell: process.platform === "win32" });
  server.on("exit", (code) => process.exit(code ?? 0));
}

main().catch((e) => { console.error(e); process.exit(1); });
