import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { loadCatalog } from "../load"
import { CatalogRecordSchema } from "../schema"
import { checkTranslation, clip, parseTranslation, sourceOf, translationRequest } from "../translate"

const make = (sourceId: string, features = ["Soft leather", "Zip closure", "Card slots", "RFID", "Gift box"]) => CatalogRecordSchema.parse({
  sourceId, title: "Slim leather wallet", description: "A slim wallet. ".repeat(80).trim(), features, priceUsd: 20, store: "Acme",
  image: "https://m.media-amazon.com/images/I/a.jpg", details: {}, category: "bags", sizeKind: "onesize",
  inventory: { kind: "onesize", synthetic: true, variants: [{ size: "one-size", stock: 3 }] } })
const batch = [make("AAAAAA1"), make("AAAAAA2", ["One"])]
const reply = (items: unknown[]) => JSON.stringify({ items })
const good = [
  { id: "AAAAAA1", title: "Ví da mỏng", description: "Ví mỏng.", features: ["Da mềm", "Khóa kéo", "Ngăn thẻ", "Chống RFID"] },
  { id: "AAAAAA2", title: "Ví da", description: "Ví.", features: ["Một"] },
]

describe("catalog translation", () => {
  it("clips at sentence ends and sends at most four short features", () => {
    expect(clip("One. Two. Three.", 100)).toBe("One. Two. Three.")
    expect(clip("Alpha beta. Gamma delta epsilon zeta.", 20)).toBe("Alpha beta.")
    const source = sourceOf(batch[0])
    expect(source.description.length).toBeLessThanOrEqual(700)
    expect(source.features).toHaveLength(4)
    const request = translationRequest(batch)
    expect(request.tools).toEqual([])
    expect(JSON.parse(request.messages[1].content!).items.map((i: { id: string }) => i.id)).toEqual(["AAAAAA1", "AAAAAA2"])
  })

  it("keeps each valid product of a reply and returns the rest as failed", () => {
    expect(checkTranslation(reply(good), batch)).toMatchObject({ reason: null, failed: [] })
    expect(checkTranslation("```json\n" + reply(good) + "\n```", batch).items).toHaveLength(2)
    expect(checkTranslation(reply([good[1], good[0]]), batch).items.map((i) => i.sourceId)).toEqual(["AAAAAA1", "AAAAAA2"])
    const partial = checkTranslation(reply([good[0], { ...good[1], description: "", features: [] }]), batch)
    expect(partial.items.map((i) => i.sourceId)).toEqual(["AAAAAA1"])
    expect(partial.failed.map((r) => r.sourceId)).toEqual(["AAAAAA2"])
    expect(checkTranslation(reply([{ ...good[1], features: ["a", "b"] }]), batch).failed).toHaveLength(2)
    expect(checkTranslation(reply([{ ...good[0], id: "OTHER" }]), batch).items).toEqual([])
    expect(checkTranslation("not json", batch)).toMatchObject({ reason: "not_json", failed: batch })
    expect(parseTranslation(null, batch)).toBeNull()
  })

  it("attaches the latest translation per product when loading the catalog", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "catalog-"))
    const subset = path.join(dir, "subset.jsonl"), tr = path.join(dir, "tr.jsonl")
    fs.writeFileSync(subset, batch.map((r) => JSON.stringify(r)).join("\n") + "\n")
    const line = (vi: typeof good[0]) => JSON.stringify({ sourceId: vi.id, vi, promptVersion: "v", model: "m" })
    fs.writeFileSync(tr, [line(good[0]), line({ ...good[0], title: "Ví da mỏng (sửa)" })].join("\n") + "\n")
    const records = loadCatalog(subset, tr)
    expect(records[0].vi?.title).toBe("Ví da mỏng (sửa)")
    expect(records[1].vi).toBeUndefined()
    expect(loadCatalog(subset, path.join(dir, "missing.jsonl")).every((r) => !r.vi)).toBe(true)
    fs.rmSync(dir, { recursive: true, force: true })
  })
})
