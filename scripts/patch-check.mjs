#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const fakebleHome = process.env.FAKEBLE_HOME || join(homedir(), ".local", "share", "fakeble");
const salonDir = process.env.FAKEBLE_SALON_DIR || join(fakebleHome, "salon");
const patchFile = join(repoRoot, "patches", "salon-fakeble.patch");

if (!existsSync(join(salonDir, ".git"))) {
  console.error(`Salon checkout not found: ${salonDir}`);
  process.exit(1);
}

const reverse = spawnSync("git", ["apply", "--reverse", "--check", patchFile], {
  cwd: salonDir,
  stdio: "inherit"
});

if (reverse.status === 0) {
  console.log("Fakeble Salon patch is applied.");
  process.exit(0);
}

const forward = spawnSync("git", ["apply", "--check", patchFile], {
  cwd: salonDir,
  stdio: "inherit"
});

if (forward.status === 0) {
  console.log("Fakeble Salon patch can be applied but is not applied yet.");
  process.exit(1);
}

console.error("Fakeble Salon patch neither applies nor reverses cleanly.");
process.exit(2);

