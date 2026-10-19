import { createHash } from "node:crypto"
import type { EmbeddingProvider } from "../../src/lib/ai/embeddings/provider"

// Deterministic storage/contract double, never a semantic embedding or quality baseline.
export const embeddingDouble: EmbeddingProvider = {
  model: { id: "fixture-sha256-v1", dimension: 384, maxChars: 1200, kind: "test-double" },
  embed: async (texts) => texts.map((text) => {
    const hash = createHash("sha256").update(text).digest()
    const vector = Array<number>(384).fill(0)
    for (let i = 0; i < 16; i++) { vector[hash.readUInt16LE(i * 2) % 384] += 1 }
    return vector
  }),
}
