import { readdirSync, readFileSync, statSync } from "node:fs"
import { join } from "node:path"

const SKIP = new Set(["node_modules", ".git", ".next", ".medusa", ".venv", ".cache", ".ci-out", "dist", "build", "uv.lock", "pnpm-lock.yaml"])
const PATTERNS = [
  ["anthropic-key", /sk-ant-[A-Za-z0-9_-]{20,}/],
  ["openai-style-key", /\bsk-[A-Za-z0-9]{32,}\b/],
  ["aws-access-key", /\bAKIA[0-9A-Z]{16}\b/],
  ["github-token", /\bgh[pousr]_[A-Za-z0-9]{36,}\b/],
  ["slack-token", /\bxox[abprs]-[A-Za-z0-9-]{10,}/],
  ["stripe-live", /\b(sk|rk)_live_[A-Za-z0-9]{16,}/],
  ["private-key", /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/],
]
const root = process.argv[2] ?? "."
let hits = 0
let scanned = 0
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue
    const p = join(dir, name)
    const s = statSync(p)
    if (s.isDirectory()) { walk(p); continue }
    if (s.size > 2_000_000) continue
    if (/^\.env(\..+)?$/.test(name) && !name.endsWith(".template")) {
      hits += 1
      console.log(`SECRET-FILE ${p} (dotenv file must not be in the tree)`)
      continue
    }
    let text
    try { text = readFileSync(p, "utf8") } catch { continue }
    if (text.includes("\0")) continue
    scanned += 1
    for (const [id, re] of PATTERNS) {
      if (re.test(text)) { hits += 1; console.log(`SECRET-SHAPE ${id} in ${p}`) }
    }
  }
}
walk(root)
console.log(`secret scan: ${scanned} files, ${hits} findings`)
process.exit(hits ? 1 : 0)
