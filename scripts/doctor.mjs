#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { existsSync, lstatSync, readFileSync, realpathSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const home = homedir();
const fakebleHome = process.env.FAKEBLE_HOME || join(home, ".local", "share", "fakeble");
const salonDir = process.env.FAKEBLE_SALON_DIR || join(fakebleHome, "salon");
const expectedFakebleBin = join(repoRoot, "bin", "fakeble");

let failures = 0;
let warnings = 0;

function run(command, args = [], options = {}) {
  return spawnSync(command, args, {
    encoding: "utf8",
    timeout: options.timeout ?? 15000,
    ...options
  });
}

function shell(command, options = {}) {
  return run("bash", ["-lc", command], options);
}

function firstLine(value) {
  return String(value || "").trim().split(/\r?\n/)[0] || "";
}

function commandPath(command) {
  const result = shell(`command -v ${command}`);
  return result.status === 0 ? firstLine(result.stdout) : "";
}

function pass(name, detail = "") {
  console.log(`[ok] ${name}${detail ? `: ${detail}` : ""}`);
}

function warn(name, detail = "") {
  warnings += 1;
  console.log(`[warn] ${name}${detail ? `: ${detail}` : ""}`);
}

function fail(name, detail = "") {
  failures += 1;
  console.log(`[fail] ${name}${detail ? `: ${detail}` : ""}`);
}

function checkCommand(command, args = ["--version"], required = true) {
  const path = commandPath(command);
  if (!path) {
    (required ? fail : warn)(command, "not found on PATH");
    return null;
  }

  if (args === null) {
    pass(command, path);
    return path;
  }

  const result = run(command, args);
  if (result.status === 0) {
    pass(command, `${path} (${firstLine(result.stdout || result.stderr)})`);
  } else {
    (required ? fail : warn)(command, `${path}; version check failed`);
  }
  return path;
}

function checkNode() {
  const major = Number.parseInt(process.versions.node.split(".")[0], 10);
  if (major >= 20) {
    pass("node", process.version);
  } else {
    fail("node", `${process.version}; Node 20+ is required`);
  }
}

function checkSalonPatch() {
  if (!existsSync(join(salonDir, "package.json"))) {
    fail("salon", `not installed at ${salonDir}`);
    return;
  }

  const checks = [
    ["src/tmux-backend.ts", "return \"Enter\";", "Codex submit key patch"],
    ["src/tmux-backend.ts", "submitDelayMsForGuestMessage", "Codex multiline submit delay patch"],
    ["src/tmux-backend.ts", "sleepMs(150 * (attempt + 1))", "tmux respawn retry patch"],
    ["src/main.ts", "function resolvePiBin()", "host Pi binary resolution patch"],
    ["src/extension.ts", "SALON_CODEX_MODEL", "Codex model override patch"],
    ["src/setup.ts", "codexNotifyChainPath", "Codex notify chain patch"]
  ];

  let ok = true;
  for (const [relativePath, needle, label] of checks) {
    const absolutePath = join(salonDir, relativePath);
    if (!existsSync(absolutePath) || !readFileSync(absolutePath, "utf8").includes(needle)) {
      fail(label, `missing in ${absolutePath}`);
      ok = false;
    }
  }

  if (ok) pass("salon patches", salonDir);

  const salonBin = join(salonDir, "bin", "salon");
  if (existsSync(salonBin)) {
    pass("salon executable", salonBin);
  } else {
    fail("salon executable", `missing ${salonBin}`);
  }
}

function checkFakebleCommand() {
  const path = commandPath("fakeble");
  if (!path) {
    warn("fakeble command", "not on PATH; run npm run install:local -- --yes");
    return;
  }

  try {
    const resolved = realpathSync(path);
    if (resolved === realpathSync(expectedFakebleBin)) {
      pass("fakeble command", path);
    } else {
      warn("fakeble command", `${path} resolves to ${resolved}, expected ${expectedFakebleBin}`);
    }
  } catch (error) {
    warn("fakeble command", error.message);
  }
}

function checkPiPackages() {
  if (!commandPath("pi")) return;

  const result = run("pi", ["list"], { timeout: 20000 });
  if (result.status !== 0) {
    fail("pi packages", "pi list failed");
    return;
  }

  const output = result.stdout || "";
  const requiredPackages = [
    "claude-code-tmux",
    "pi-claude-bridge",
    "@howaboua/pi-codex-conversion",
    "pi-codex-search",
    "@kmiyh/pi-codex-plan-limits"
  ];

  for (const packageName of requiredPackages) {
    if (output.includes(packageName)) {
      pass(`pi package ${packageName}`);
    } else {
      fail(`pi package ${packageName}`, "not installed");
    }
  }
}

function checkCodexSubscriptionModels() {
  if (!commandPath("pi")) return;
  const result = run("pi", ["--list-models", "openai-codex"], { timeout: 20000 });
  if (result.status !== 0) {
    warn("openai-codex models", "could not list models; run codex and complete subscription login");
    return;
  }

  if (`${result.stdout || ""}${result.stderr || ""}`.includes("openai-codex")) {
    pass("openai-codex models", "Pi can see Codex subscription models");
  } else {
    warn("openai-codex models", "no openai-codex rows found");
  }
}

function checkCodexNotifyHook() {
  const configPath = join(home, ".codex", "config.toml");
  if (!existsSync(configPath)) {
    warn("codex notify hook", `${configPath} does not exist yet`);
    return;
  }

  const content = readFileSync(configPath, "utf8");
  const normalizedContent = content.replace(/\\+\//g, "/");
  if (normalizedContent.includes(join(salonDir, "hooks", "codex-notify-chain.sh"))) {
    pass("codex notify hook", "Fakeble chain is configured");
  } else if (content.includes("agent-response.sh")) {
    warn("codex notify hook", "Salon hook is configured directly; reinstall Fakeble to preserve other notify hooks");
  } else {
    warn("codex notify hook", "Fakeble hook is not configured yet; run npm run install:local -- --yes");
  }
}

function checkClaudeHooks() {
  const settingsPath = join(home, ".claude", "settings.json");
  if (!existsSync(settingsPath)) {
    warn("claude hooks", `${settingsPath} does not exist yet`);
    return;
  }

  const content = readFileSync(settingsPath, "utf8");
  if (content.includes(join(salonDir, "hooks", "agent-response.sh"))) {
    pass("claude hooks", "Salon response hook is configured");
  } else {
    warn("claude hooks", "Salon response hook is not configured yet; run npm run install:local -- --yes");
  }
}

function checkPromptTemplate() {
  const promptPath = join(home, ".pi", "agent", "prompts", "fakeble.md");
  if (existsSync(promptPath)) {
    pass("Pi prompt template", promptPath);
  } else {
    warn("Pi prompt template", "missing ~/.pi/agent/prompts/fakeble.md");
  }
}

console.log(`Fakeble doctor`);
console.log(`repo: ${repoRoot}`);
console.log(`home: ${fakebleHome}`);
console.log("");

checkNode();
checkCommand("npm");
checkCommand("git");
checkCommand("tmux", ["-V"]);
checkCommand("jq", ["--version"]);
checkCommand("nc", null, false);
checkCommand("pi", ["--version"]);
checkCommand("claude", ["--version"]);
checkCommand("codex", ["--version"]);
checkFakebleCommand();
checkSalonPatch();
checkPiPackages();
checkCodexSubscriptionModels();
checkCodexNotifyHook();
checkClaudeHooks();
checkPromptTemplate();

console.log("");
if (failures > 0) {
  console.log(`Fakeble doctor failed: ${failures} failure(s), ${warnings} warning(s).`);
  process.exit(1);
}

console.log(`Fakeble doctor passed: ${warnings} warning(s).`);
