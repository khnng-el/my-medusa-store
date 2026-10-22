import artifact from "./e5-artifact.json"
import { defaultE5Path, verifyE5Cache } from "./e5-cache"
import { validateEmbeddings } from "./provider"
import type { EmbeddingProvider } from "./provider"
import { AiError } from "../errors"

interface E5Runtime {
  tokenize(text: string): Promise<number[]>
  infer(text: string): Promise<number[]>
  dispose(): Promise<void>
}

export class E5Local implements EmbeddingProvider {
  readonly model = { id: artifact.id, dimension: 384, maxChars: 1200, kind: "semantic" as const }
  constructor(private readonly runtime: E5Runtime) {}
  async embed(texts: string[], kind: "document" | "query"): Promise<number[][]> {
    if (!["document", "query"].includes(kind) || !Array.isArray(texts) || !texts.length || texts.length > 50 ||
      texts.some((text) => typeof text !== "string" || !text.trim() || text.length > this.model.maxChars)) {
      throw new AiError("invalid_input")
    }
    try {
      const prefixed = texts.map((text) => artifact.prefixes[kind] + text.trim())
      // Validate the whole input before inference; characters do not replace a token budget.
      for (const text of prefixed) {
        const tokens = await this.runtime.tokenize(text)
        if (!tokens.length || tokens.length > artifact.maxTokens) { throw new AiError("invalid_input") }
      }
      const vectors: number[][] = []
      for (const text of prefixed) {
        const vector = validateEmbeddings([await this.runtime.infer(text)], 1, this.model)[0]
        const norm = Math.sqrt(vector.reduce((sum, value) => sum + value * value, 0))
        if (Math.abs(norm - 1) > 0.001) { throw new AiError("invalid_output") }
        vectors.push(vector)
      }
      return vectors
    } catch (error) { throw error instanceof AiError ? error : new AiError("upstream") }
  }
  async dispose() { await this.runtime.dispose() }
}

export async function loadE5Local(root = defaultE5Path): Promise<E5Local> {
  await verifyE5Cache(root)
  try {
    const { pipeline, env } = await import("@huggingface/transformers")
    if (env.version !== artifact.runtimeVersion) { throw new AiError("configuration") }
    env.allowRemoteModels = false
    env.useBrowserCache = false
    const extractor = await pipeline("feature-extraction", root, { device: "cpu", dtype: "q8", local_files_only: true })
    return new E5Local({
      tokenize: async (text) => Array.from(extractor.tokenizer(text, { truncation: false, padding: false }).input_ids.data, Number),
      infer: async (text) => (await extractor(text, { pooling: "mean", normalize: true })).tolist()[0] as number[],
      dispose: async () => { await extractor.dispose() },
    })
  } catch (error) { throw error instanceof AiError ? error : new AiError("configuration") }
}
