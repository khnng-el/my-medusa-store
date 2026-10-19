const { mkdtempSync, cpSync, symlinkSync, rmSync } = require("node:fs")
const { resolve, basename } = require("node:path")
const { spawnSync } = require("node:child_process")
const { tmpdir } = require("node:os")
const root = resolve(__dirname, ".."),
  copy = mkdtempSync(resolve(tmpdir(), "medusa-pl08-s1-check-"))
const mode = process.argv[2]
if (!["lint", "build"].includes(mode)) throw new Error("AI_UI_CHECK_MODE_INVALID")
try {
  cpSync(root, copy, {
    recursive: true,
    filter: (path) =>
      !["node_modules", ".next", ".turbo", "dist", "test-results", "playwright-report"].includes(basename(path)) &&
      !basename(path).startsWith(".env"),
  })
  symlinkSync(resolve(root, "node_modules"), resolve(copy, "node_modules"), "dir")
  const args = mode === "lint" ? ["lint", ...process.argv.slice(3)] : ["build"]
  const env = {
    PATH: process.env.PATH,
    NODE_ENV: mode === "build" ? "production" : "development",
    NEXT_TELEMETRY_DISABLED: "1",
    NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY: "pk_test_placeholder",
    NEXT_PUBLIC_MEDUSA_BACKEND_URL: "http://127.0.0.1:9",
    NEXT_PUBLIC_BASE_URL: "http://localhost:8000",
  }
  const result = spawnSync(process.execPath, [require.resolve("next/dist/bin/next"), ...args], {
    cwd: copy,
    env,
    stdio: "inherit",
    timeout: 240000,
  })
  process.exitCode = result.status ?? 1
} finally {
  rmSync(copy, { recursive: true, force: true })
}
