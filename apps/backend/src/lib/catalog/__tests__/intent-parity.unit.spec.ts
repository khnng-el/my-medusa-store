import fs from "node:fs"
import path from "node:path"
import { forNewKind, keepShopperWords, readIntent } from "../rag/intent"

// Same file as apps/ai-service/tests/test_intent_parity.py: both runtimes must pass every case.
const repo = path.resolve(process.cwd(), "../..")
const cases = JSON.parse(fs.readFileSync(path.join(repo, "ai-evals/cases/vi-intent-parity-v1.json"), "utf8"))

describe(`shared Vietnamese intent cases (${cases.version})`, () => {
  it.each(cases.readIntent as Array<[string, object]>)("readIntent(%j)", (text, expected) => {
    expect(readIntent(text)).toEqual(expected)
  })
  it.each(cases.keepShopperWords as Array<[string[], string, string[]]>)("keepShopperWords(%j, %j)", (terms, message, expected) => {
    expect(keepShopperWords({ terms }, message).terms).toEqual(expected)
  })
  it.each(cases.forNewKind as Array<[string, object | null]>)("forNewKind(previous, %j)", (message, expected) => {
    const previous = cases.forNewKindPrevious
    expect(forNewKind(previous, message)).toEqual(expected ?? previous)
  })
})
