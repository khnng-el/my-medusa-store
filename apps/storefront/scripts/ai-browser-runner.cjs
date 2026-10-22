const { mkdtempSync, cpSync, symlinkSync, rmSync, appendFileSync, writeFileSync } = require("node:fs")
const { resolve, basename } = require("node:path")
const { spawn, spawnSync } = require("node:child_process")
const { tmpdir } = require("node:os")
const { createServer } = require("node:net")

async function main() {
  let input = ""
  for await (const chunk of process.stdin) input += chunk
  const config = JSON.parse(input),
    root = resolve(__dirname, "..")
  if (
    !/^medusa_ai_test_p04_\d{14}_[a-f0-9]{8}$/.test(config.database) ||
    config.output !== resolve(root, "../../docs/evidence/logs/2026-10-13-pl08-s1") ||
    !/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(config.backend)
  )
    throw new Error("AI_UI_TEST_CONTEXT_INVALID")
  const copy = mkdtempSync(resolve(tmpdir(), "medusa-pl08-s1-next-"))
  const port = await new Promise((done) => {
    const s = createServer().listen(0, "127.0.0.1", () => {
      const p = s.address().port
      s.close(() => done(p))
    })
  })
  const origin = `http://127.0.0.1:${port}`
  writeFileSync(
    resolve(config.output, `next-started-${config.database}.json`),
    JSON.stringify({ database: config.database, copy, ownerPid: process.pid, ownedPort: port }),
  )
  cpSync(root, copy, {
    recursive: true,
    filter: (path) => {
      const name = basename(path)
      return (
        !["node_modules", ".next", ".turbo", "dist", "test-results", "playwright-report"].includes(name) &&
        !name.startsWith(".env")
      )
    },
  })
  symlinkSync(resolve(root, "node_modules"), resolve(copy, "node_modules"), "dir")
  const env = {
    PATH: process.env.PATH,
    NODE_ENV: "development",
    NEXT_TELEMETRY_DISABLED: "1",
    NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY: config.key,
    NEXT_PUBLIC_MEDUSA_BACKEND_URL: config.backend,
    NEXT_PUBLIC_BASE_URL: origin,
    NEXT_PUBLIC_DEFAULT_REGION: "vn",
    AI_UI_ORIGIN: origin,
    AI_UI_COOKIE_KEY: config.cookieKey,
    AI_UI_SALES_CHANNEL_ID: config.channel,
    AI_UI_BACKEND_URL: config.backend,
    XDG_CONFIG_HOME: resolve(copy, "config"),
  }
  const build = spawnSync(process.execPath, [require.resolve("next/dist/bin/next"), "build"], {
    cwd: copy,
    env: { ...env, NODE_ENV: "production", AI_UI_ORIGIN: "https://assistant.test" },
    encoding: "utf8",
    timeout: 180000,
  })
  appendFileSync(resolve(config.output, `build-${config.database}.log`), (build.stdout ?? "") + (build.stderr ?? ""))
  writeFileSync(
    resolve(config.output, `build-resources-${config.database}.json`),
    JSON.stringify(
      { database: config.database, copy, exitCode: build.status, timedOut: Boolean(build.error) },
      null,
      2,
    ),
  )
  if (build.status !== 0) {
    rmSync(copy, { recursive: true, force: true })
    throw new Error("AI_UI_BUILD_FAILED")
  }
  console.log("Isolated production build passed with owned backend fixtures; independent types/lint required")
  const child = spawn(
    process.execPath,
    [require.resolve("next/dist/bin/next"), "dev", "--hostname", "127.0.0.1", "-p", String(port)],
    { cwd: copy, env, stdio: ["ignore", "pipe", "pipe"] },
  )
  writeFileSync(
    resolve(config.output, `next-started-${config.database}.json`),
    JSON.stringify({
      database: config.database,
      copy,
      ownerPid: process.pid,
      ownedNextPid: child.pid,
      ownedPort: port,
    }),
  )
  for (const stream of [child.stdout, child.stderr])
    stream.on("data", (data) => appendFileSync(resolve(config.output, `next-${config.database}.log`), data))
  let testCode = 1,
    testPid
  try {
    let ready = false
    for (let i = 0; i < 200; i++) {
      if (child.exitCode !== null) throw new Error("AI_UI_NEXT_EXITED")
      try {
        const r = await fetch(`${origin}/vn/assistant`)
        if (r.status < 500) {
          ready = true
          break
        }
      } catch {}
      await new Promise((done) => setTimeout(done, 100))
    }
    if (!ready) throw new Error("AI_UI_NEXT_NOT_READY")
    const test = spawn(
      process.execPath,
      [require.resolve("@playwright/test/cli"), "test", "--config", resolve(copy, "playwright.config.ts")],
      {
        cwd: copy,
        env: {
          ...env,
          AI_BROWSER_TEST_CONFIG: JSON.stringify({ ...config, origin }),
          AI_BROWSER_OUTPUT: config.output,
        },
        stdio: ["ignore", "pipe", "pipe"],
      },
    )
    testPid = test.pid
    for (const stream of [test.stdout, test.stderr])
      stream.on("data", (data) => appendFileSync(resolve(config.output, `browser-${config.database}.log`), data))
    testCode = await new Promise((done) => {
      const timer = setTimeout(() => test.kill("SIGTERM"), 240000)
      test.once("exit", (code) => {
        clearTimeout(timer)
        done(code ?? 1)
      })
    })
    console.log(`Browser suite exit ${testCode}; evidence saved without network traces`)
  } finally {
    if (child.exitCode === null && child.signalCode === null) {
      child.kill("SIGTERM")
      await new Promise((done) => {
        const t = setTimeout(() => child.kill("SIGKILL"), 5000)
        child.once("exit", () => {
          clearTimeout(t)
          done()
        })
      })
    }
    writeFileSync(
      resolve(config.output, `browser-resources-${config.database}.json`),
      JSON.stringify(
        {
          database: config.database,
          copy,
          ownedNextPid: child.pid,
          ownedBrowserRunnerPid: testPid,
          ownedPort: port,
          stopped: child.exitCode !== null || child.signalCode !== null,
          testCode,
        },
        null,
        2,
      ),
    )
    rmSync(copy, { recursive: true, force: true })
  }
  process.exitCode = testCode
}
main().catch((error) => {
  console.error(
    ["AI_UI_TEST_CONTEXT_INVALID", "AI_UI_NEXT_EXITED", "AI_UI_NEXT_NOT_READY"].includes(error.message)
      ? error.message
      : "AI_UI_BROWSER_RUNNER_FAILED",
  )
  process.exitCode = 1
})
