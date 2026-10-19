import { existsSync, readdirSync, readFileSync, statSync } from "node:fs"
import { dirname, join, resolve } from "node:path"

const SKIP = new Set(["node_modules", ".git", ".next", ".medusa", ".venv", ".cache", ".ci-out", "dist", "build"])
const files = []
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue
    const p = join(dir, name)
    const s = statSync(p)
    if (s.isDirectory()) walk(p)
    else if (name.endsWith(".md") && (dir === "." || p.startsWith("docs") || p.startsWith("ai-evals") || p.startsWith("infra"))) files.push(p)
  }
}
walk(".")

let broken = 0
for (const file of files) {
  const text = readFileSync(file, "utf8").replace(/```[\s\S]*?```/g, "")
  for (const m of text.matchAll(/\]\(([^)\s]+)\)/g)) {
    const target = m[1].split("#")[0]
    if (!target || /^[a-z]+:/i.test(target)) continue
    const path = resolve(dirname(file), target)
    if (!existsSync(path)) {
      broken += 1
      console.log(`BROKEN ${file} -> ${m[1]}`)
    }
  }
}
console.log(`docs links: ${files.length} files, ${broken} broken`)
process.exit(broken ? 1 : 0)
