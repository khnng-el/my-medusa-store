import rawFixtures from "../fixtures/policies.json"
import { FixturePoliciesSchema } from "../contracts"
import type { KnowledgeProvider, PolicyPassage } from "../contracts"
import { Bm25Index } from "../retrieval/bm25"

export class FixtureKnowledge implements KnowledgeProvider {
  private readonly index: Bm25Index

  constructor(fixtures: unknown = rawFixtures) {
    this.index = new Bm25Index(FixturePoliciesSchema.parse(fixtures).passages)
  }

  async retrieve(input: string, inputLimit: number): Promise<PolicyPassage[]> {
    return this.index.retrieve(input, inputLimit)
  }
}
