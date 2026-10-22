import { createHash, randomUUID } from "node:crypto"
import { mkdir, lstat, readFile, writeFile, unlink, rmdir } from "node:fs/promises"
import { join, resolve } from "node:path"
import { AiError } from "../errors"

const defaultRoot = resolve(__dirname, "../../../../.cache/knowledge-writer-locks")

// Single host, shared lock root. Crash locks require operator inspection; never auto-expire.
export async function withWriterLock<T>(key: string, action: () => Promise<T>, root = defaultRoot): Promise<T> {
  if (typeof key !== "string" || !key.length || key.length > 2000) { throw new AiError("configuration") }
  const path = join(root, createHash("sha256").update(key).digest("hex")), token = randomUUID()
  try {
    await mkdir(root, { recursive: true })
    const stat = await lstat(root)
    if (!stat.isDirectory() || stat.isSymbolicLink()) { throw new AiError("configuration") }
    await mkdir(path)
  } catch { throw new AiError("configuration") }
  const owner = JSON.stringify({ token, pid: process.pid })
  try {
    await writeFile(join(path, "owner.json"), owner, { flag: "wx", mode: 0o600 })
    return await action()
  } finally {
    try {
      if (await readFile(join(path, "owner.json"), "utf8") !== owner) { throw new AiError("configuration") }
      await unlink(join(path, "owner.json"))
      await rmdir(path)
    } catch { throw new AiError("configuration") }
  }
}
