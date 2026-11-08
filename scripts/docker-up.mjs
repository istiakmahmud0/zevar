// Starts the Zevar Postgres container. Attempts to launch Docker Desktop
// if the daemon isn't running, then waits until it is healthy.
import { execFileSync, execSync, spawn } from "node:child_process";
import { existsSync } from "node:fs";

const DOCKER_DESKTOP = [
  "C:\\Program Files\\Docker\\Docker\\Docker Desktop.exe",
  "C:\\Program Files (x86)\\Docker\\Docker\\Docker Desktop.exe",
];

function dockerReady() {
  try {
    execSync("docker info", { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

async function waitForDocker(timeoutMs = 120000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (dockerReady()) return true;
    await new Promise((r) => setTimeout(r, 3000));
  }
  return false;
}

if (!dockerReady()) {
  console.log("Docker daemon not running. Launching Docker Desktop...");
  const exe = DOCKER_DESKTOP.find(existsSync);
  if (exe) {
    spawn(exe, [], { detached: true, stdio: "ignore" }).unref();
  } else {
    console.error(
      "Docker Desktop not found. Please install it or start it manually, then re-run: pnpm db:up"
    );
    process.exit(1);
  }
  const ok = await waitForDocker();
  if (!ok) {
    console.error("Timed out waiting for Docker Desktop to start. Start it manually and re-run: pnpm db:up");
    process.exit(1);
  }
}

console.log("Docker daemon is up. Starting zevar-db container...");
execSync("docker compose up -d", { stdio: "inherit" });

// Wait for the postgres health check
const start = Date.now();
while (Date.now() - start < 60000) {
  try {
    // execFileSync bypasses the shell; single quotes in a string command would
    // be passed literally by cmd.exe on Windows (output "'healthy'" !== "healthy").
    const out = execFileSync(
      "docker",
      ["inspect", "--format", "{{.State.Health.Status}}", "zevar-db"],
      { encoding: "utf8" }
    ).trim();
    if (out === "healthy") {
      console.log("✓ zevar-db is healthy on postgres://zevar:...@localhost:5432/zevar");
      process.exit(0);
    }
  } catch {
    /* container may not exist yet */
  }
  await new Promise((r) => setTimeout(r, 2000));
}
console.error("Container started but health check timed out. Check: docker logs zevar-db");
process.exit(1);
