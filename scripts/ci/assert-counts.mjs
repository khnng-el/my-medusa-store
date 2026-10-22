import { readFileSync } from "node:fs"

const ledger = JSON.parse(readFileSync(new URL("./ledger.json", import.meta.url), "utf8"))
const [group, dir] = process.argv.slice(2)
const read = (f) => readFileSync(`${dir}/${f}`, "utf8")
const checks = []

if (group === "unit") {
  const backend = read("backend-unit.log").match(/Tests:\s+(\d+) passed, (\d+) total/)
  checks.push(["backend unit passed", backend ? Number(backend[1]) : -1, ledger.minimums.backendUnit, backend && backend[1] === backend[2]])
  const ui = read("storefront-unit.log").match(/(?:ℹ|#) pass (\d+)/)
  checks.push(["storefront unit passed", ui ? Number(ui[1]) : -1, ledger.minimums.storefrontUnit, true])
}
if (group === "python") {
  const py = read("pytest.log").match(/(\d+) passed/)
  checks.push(["pytest passed", py ? Number(py[1]) : -1, ledger.minimums.pytest, !/failed|error/i.test(read("pytest.log").split("\n").slice(-3).join(" "))])
}

let bad = false
for (const [name, actual, min, clean] of checks) {
  const ok = actual >= min && clean
  console.log(`COUNT ${name}: ${actual} (min ${min}) ${ok ? "ok" : "FAIL"}`)
  if (!ok) bad = true
}
process.exit(bad ? 1 : 0)
