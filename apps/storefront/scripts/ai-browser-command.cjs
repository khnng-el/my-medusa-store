const { spawn } = require("node:child_process")
const { resolve } = require("node:path")
const evidence = resolve(__dirname, "../../../docs/evidence/logs/2026-10-13-pl08-s1")
const child = spawn(process.execPath, ["integration-tests/ai-pipeline-runner.cjs", "storefront-ui"], {
  cwd: resolve(__dirname, "../../backend"),
  env: {
    PATH: process.env.PATH,
    XDG_CONFIG_HOME: "/private/tmp/medusa-pl08-s1-config",
    AI_PYTHON_TEST_EVIDENCE_DIR: evidence,
  },
  stdio: "inherit",
})
child.on("exit", (code) => {
  process.exitCode = code ?? 1
})
