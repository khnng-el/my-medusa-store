import { createHash, randomUUID } from "node:crypto"
import { createReadStream } from "node:fs"
import { lstat, mkdir, open, rename, rm } from "node:fs/promises"
import { join, resolve } from "node:path"
import artifact from "./e5-artifact.json"
import { AiError } from "../errors"

export const defaultE5Path = resolve(__dirname, "../../../../.cache/ai-models", `e5-${artifact.revision}`)

async function fileValid(root: string, file: typeof artifact.files[number]): Promise<boolean> {
  try {
    const stat = await lstat(join(root, file.path))
    if (!stat.isFile() || stat.isSymbolicLink() || stat.size !== file.size) { throw new AiError("configuration") }
    const digest = createHash("sha256")
    for await (const bytes of createReadStream(join(root, file.path))) { digest.update(bytes) }
    if (digest.digest("hex") !== file.sha256) { throw new AiError("configuration") }
    return true
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") { return false }
    throw new AiError("configuration")
  }
}

async function safeRoot(root: string, create = false) {
  try {
    if (create) { await mkdir(root, { recursive: true }) }
    const stat = await lstat(root)
    if (!stat.isDirectory() || stat.isSymbolicLink()) { throw new AiError("configuration") }
    if (create) { await mkdir(join(root, "onnx"), { recursive: true }) }
    const onnx = await lstat(join(root, "onnx"))
    if (!onnx.isDirectory() || onnx.isSymbolicLink()) { throw new AiError("configuration") }
  } catch { throw new AiError("configuration") }
}

export async function verifyE5Cache(root = defaultE5Path) {
  await safeRoot(root)
  for (const file of artifact.files) {
    if (!await fileValid(root, file)) { throw new AiError("configuration") }
  }
  return { revision: artifact.revision, files: artifact.files, bytes: artifact.files.reduce((sum, f) => sum + f.size, 0) }
}

export async function prepareE5Cache(root = defaultE5Path, fetcher: typeof fetch = fetch) {
  await safeRoot(root, true)
  for (const file of artifact.files) {
    if (await fileValid(root, file)) { continue }
    const temporary = join(root, `${file.path}.${randomUUID()}.partial`)
    let handle: Awaited<ReturnType<typeof open>> | undefined
    try {
      const response = await fetcher(`https://huggingface.co/${artifact.repo}/resolve/${artifact.revision}/${file.path}`, {
        signal: AbortSignal.timeout(600000),
      })
      if (!response.ok || !response.body) { throw new AiError("upstream") }
      handle = await open(temporary, "wx", 0o600)
      const reader = response.body.getReader(), hash = createHash("sha256")
      let size = 0
      try {
        while (true) {
          const { done, value } = await reader.read()
          if (done) { break }
          size += value.byteLength
          if (size > file.size) { throw new AiError("invalid_output") }
          hash.update(value)
          await handle.writeFile(value)
        }
        if (size !== file.size || hash.digest("hex") !== file.sha256) { throw new AiError("invalid_output") }
      } finally { await reader.cancel() }
      await handle.close()
      handle = undefined
      await rename(temporary, join(root, file.path))
      console.log(`E5 artifact verified: ${file.path} (${size} bytes)`)
    } catch (error) {
      throw error instanceof AiError ? error : new AiError("upstream")
    } finally {
      await handle?.close()
      await rm(temporary, { force: true })
    }
  }
  return verifyE5Cache(root)
}
