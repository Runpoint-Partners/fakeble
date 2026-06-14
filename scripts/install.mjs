#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import {
  chmodSync,
  copyFileSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  symlinkSync
} from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import readline from "node:readline/promises";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const assumeYes = args.includes("--yes") || args.includes("-y");
const homeArg = args.find((arg) => arg.startsWith("--home="));
const fakebleHome = homeArg?.slice("--home=".length) || process.env.FAKEBLE_HOME || join(homedir(), ".local", "share", "fakeble");
const salonDir = process.env.FAKEBLE_SALON_DIR || join(fakebleHome, "salon");
const binDir = join(homedir(), ".local", "bin");
const fakebleLink = join(binDir, "fakeble");
const fakebleBin = join(repoRoot, "bin", "fakeble");
const patchFile = join(repoRoot, "patches", "salon-fakeble.patch");

const piPackages = [
  "npm:claude-code-tmux",
  "npm:pi-claude-bridge",
  "npm:@howaboua/pi-codex-conversion",
  "npm:pi-codex-search",
  "npm:@kmiyh/pi-codex-plan-limits"
];

const globalNpmPackages = [
  "@earendil-works/pi-coding-agent",
  "@earendil-works/pi-ai",
  "typebox"
];

function run(command, commandArgs = [], options = {}) {
  console.log(`$ ${[command, ...commandArgs].join(" ")}`);
  const result = spawnSync(command, commandArgs, {
    cwd: options.cwd || repoRoot,
    env: { ...process.env, ...(options.env || {}) },
    stdio: options.capture ? "pipe" : "inherit",
    encoding: options.capture ? "utf8" : undefined,
    timeout: options.timeout ?? 120000
  });
  if (result.status !== 0) {
    throw new Error(`${command} ${commandArgs.join(" ")} failed with exit ${result.status}`);
  }
  return result;
}

function commandExists(command) {
  const result = spawnSync("bash", ["-lc", `command -v ${command}`], { encoding: "utf8" });
  return result.status === 0 && result.stdout.trim();
}

async function confirm() {
  if (assumeYes) return;
  console.log("Fakeble will install/update Pi packages, clone Salon into:");
  console.log(`  ${salonDir}`);
  console.log("and point ~/.local/bin/fakeble at this repo.");
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const answer = await rl.question("Continue? [y/N] ");
  rl.close();
  if (!/^y(es)?$/i.test(answer.trim())) {
    console.log("Cancelled.");
    process.exit(0);
  }
}

function requireCommand(command, installHint) {
  if (commandExists(command)) return;
  throw new Error(`${command} is required. ${installHint}`);
}

function ensureNodeVersion() {
  const major = Number.parseInt(process.versions.node.split(".")[0], 10);
  if (major < 20) {
    throw new Error(`Node ${process.version} found. Fakeble requires Node 20 or newer.`);
  }
}

function installCliIfMissing(command, npmPackage) {
  if (commandExists(command)) return;
  console.log(`${command} not found; installing ${npmPackage} with npm -g.`);
  run("npm", ["install", "-g", npmPackage], { timeout: 300000 });
}

function ensurePiPackages() {
  run("npm", ["install", "-g", ...globalNpmPackages], { timeout: 300000 });
  for (const source of piPackages) {
    run("pi", ["install", source], { timeout: 300000 });
  }
}

function salonPatchState() {
  if (!existsSync(join(salonDir, ".git"))) return "missing";
  const check = spawnSync("git", ["apply", "--check", patchFile], {
    cwd: salonDir,
    encoding: "utf8"
  });
  if (check.status === 0) return "needs-patch";

  const reverse = spawnSync("git", ["apply", "--reverse", "--check", patchFile], {
    cwd: salonDir,
    encoding: "utf8"
  });
  if (reverse.status === 0) return "patched";

  return "conflict";
}

function ensureSalon() {
  mkdirSync(fakebleHome, { recursive: true });

  if (!existsSync(join(salonDir, ".git"))) {
    if (existsSync(salonDir)) {
      throw new Error(`${salonDir} exists but is not a git checkout. Move it aside or set FAKEBLE_SALON_DIR.`);
    }
    run("git", ["clone", "https://github.com/ethe/salon.git", salonDir], { timeout: 300000 });
  }

  const patchState = salonPatchState();
  if (patchState === "needs-patch") {
    run("git", ["apply", patchFile], { cwd: salonDir });
  } else if (patchState === "patched") {
    console.log("Salon Fakeble patch is already applied.");
  } else if (patchState === "conflict") {
    throw new Error("Salon patch does not apply cleanly. Upstream Salon may have changed; inspect patches/salon-fakeble.patch.");
  }

  run("npm", ["install", "--ignore-scripts"], { cwd: salonDir, timeout: 300000 });
  run("npm", ["run", "setup"], { cwd: salonDir, timeout: 120000 });
  run("npm", ["run", "build"], { cwd: salonDir, timeout: 120000 });
}

function ensureExecutable(path) {
  chmodSync(path, 0o755);
}

function ensureFakebleSymlink() {
  mkdirSync(binDir, { recursive: true });
  ensureExecutable(fakebleBin);

  if (existsSync(fakebleLink)) {
    const stat = lstatSync(fakebleLink);
    if (stat.isSymbolicLink()) {
      const target = realpathSync(fakebleLink);
      if (target === realpathSync(fakebleBin)) {
        console.log(`${fakebleLink} already points at ${fakebleBin}`);
        return;
      }
      rmSync(fakebleLink);
    } else {
      const backup = `${fakebleLink}.bak-${Date.now()}`;
      renameSync(fakebleLink, backup);
      console.log(`Moved existing ${fakebleLink} to ${backup}`);
    }
  }

  symlinkSync(fakebleBin, fakebleLink);
  console.log(`Linked ${fakebleLink} -> ${fakebleBin}`);
}

function installPromptTemplate() {
  const promptDir = join(homedir(), ".pi", "agent", "prompts");
  mkdirSync(promptDir, { recursive: true });
  copyFileSync(join(repoRoot, "prompts", "fakeble.md"), join(promptDir, "fakeble.md"));
  console.log("Installed Pi prompt template: ~/.pi/agent/prompts/fakeble.md");
}

function printAuthNotes() {
  console.log("");
  console.log("Auth notes:");
  console.log("- If Claude Code is not logged in, run: claude");
  console.log("- If Codex is not logged in, run: codex");
  console.log("- If Pi cannot see Codex subscription models, run: pi --list-models openai-codex");
  console.log("Complete browser/passkey/MFA prompts yourself; Fakeble cannot automate those.");
}

await confirm();
ensureNodeVersion();
requireCommand("npm", "Install Node.js 20+ from https://nodejs.org/ or your system package manager.");
requireCommand("git", "Install git with your system package manager.");
requireCommand("tmux", "On macOS: brew install tmux.");
requireCommand("jq", "On macOS: brew install jq.");
requireCommand("nc", "Install netcat/nc with your system package manager.");

installCliIfMissing("pi", "@earendil-works/pi-coding-agent");
installCliIfMissing("claude", "@anthropic-ai/claude-code");
installCliIfMissing("codex", "@openai/codex");
ensurePiPackages();
ensureSalon();
ensureFakebleSymlink();
installPromptTemplate();
printAuthNotes();

console.log("");
run("node", [join(repoRoot, "scripts", "doctor.mjs")], { timeout: 120000 });

