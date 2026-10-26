import { randomUUID } from "node:crypto"
import type { MedusaContainer } from "@medusajs/framework/types"
import { MedusaCatalog } from "../lib/ai/adapters/medusa-catalog"
import { MedusaCommerce } from "../lib/ai/adapters/medusa-commerce"
import type { ConversationState, SalesContext } from "../lib/ai/contracts"
import { createStep, createWorkflow, StepResponse, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { z } from "@medusajs/framework/zod"
import { IdSchema } from "../lib/ai/contracts"
import { AiError, AiErrorCodeSchema } from "../lib/ai/errors"
import { turnContextDigest } from "../lib/ai/execution/contracts"
import type { Authority } from "../lib/ai/python-bridge/contracts"
import { callPython, validatePythonResult } from "../lib/ai/python-bridge/client"
import { shownFrom, shownTraits } from "../lib/ai/shown"
import { loadPolicySnapshot, assertPolicyFresh } from "../lib/ai/python-bridge/policy-snapshot"
import { vectorFromEnv } from "../lib/ai/python-bridge/vector-authority"
import { checkpointFromEnv, issueExecution, sha256 } from "../lib/ai/python-bridge/checkpoint"
import { AI_CONVERSATION_MODULE } from "../modules/ai-conversation"
import AiConversationModuleService from "../modules/ai-conversation/service"
import { SessionError, SESSION_MAX_TURNS } from "../modules/ai-conversation/contracts"
import { metadataObserver } from "../lib/ai/telemetry/metadata"
import { runtimeConfiguration } from "../lib/ai/runtime-configuration"
import { readAiSessionWorkflow } from "./ai-session"

export const PythonTurnSchema = z.strictObject({ sessionId: IdSchema, capability: z.string().max(128),
  customerId: IdSchema.optional(), allowedSalesChannelIds: z.array(IdSchema).max(100),
  requestId: IdSchema, expectedRevision: z.number().int().min(0).max(60), message: z.string().trim().min(1).max(4000),
  focusProductId: IdSchema.optional() })
type PythonTurnInput = z.infer<typeof PythonTurnSchema>

async function focusedState(container: MedusaContainer, session: { sales: SalesContext; state: ConversationState },
  productId: string): Promise<ConversationState> {
  const [fact] = await new MedusaCatalog(container).getProducts([productId], session.sales)
  if (!fact) { throw new AiError("invalid_input") }
  const quotes = await new MedusaCommerce(container).quote(fact.variantIds.slice(0, 20), session.sales, 1)
  const traits = await shownTraits(container, [productId])
  // The earlier search's conditions (another kind, a colour, a size, a budget) describe that search, not this product:
  // kept, they would filter out the very product the shopper asks about. The history stays (measures, preferences).
  return { ...session.state, conditions: null,
    shown: shownFrom({ productIds: [productId] }, quotes, session.sales.currency, traits) }
}

const pythonAiTurnStep = createStep("python-ai-turn", async (value: PythonTurnInput, { container }) => {
  const input = PythonTurnSchema.parse(value)
  const { result: { session } } = await readAiSessionWorkflow(container).run({ input: {
    sessionId: input.sessionId, capability: input.capability, customerId: input.customerId,
    allowedSalesChannelIds: input.allowedSalesChannelIds,
  } })
  const service = container.resolve<AiConversationModuleService>(AI_CONVERSATION_MODULE)
  const credentials = { capability: input.capability, customerId: input.customerId,
    allowedSalesChannelIds: input.allowedSalesChannelIds }
  const commit = { sessionId: input.sessionId, credentials, requestId: input.requestId,
    expectedRevision: input.expectedRevision, message: input.message }
  const prior = await service.findCommittedTurn(commit)
  if (prior) {
    const replayTrace = metadataObserver().start(randomUUID())
    replayTrace.link(prior.result.traceId)
    replayTrace.event("replay", { replayed: true, status: "ok" })
    replayTrace.finish({ replayed: true, status: "ok", modelCalls: 0, toolCalls: 0, retries: 0 })
    return new StepResponse(prior)
  }
  if (session.revision !== input.expectedRevision) { throw new SessionError("SESSION_REVISION_CONFLICT") }
  // A product the shopper asks about from its page becomes the one shown product, so "mẫu này" resolves to it. Medusa
  // checks it is published in the session's channel and prices it from its own quotes; nothing comes from the client
  // but the id. The state (and so the context digest) carries it, so a retry with another product conflicts.
  const state = input.focusProductId ? await focusedState(container, session, input.focusProductId) : session.state
  if (session.revision >= SESSION_MAX_TURNS) { throw new SessionError("SESSION_LIMIT") }
  if (session.configurationId !== runtimeConfiguration().configurationId) { throw new AiError("configuration") }
  const traceId = randomUUID()
  const trace = metadataObserver().start(traceId)
  const toolLeases = service.pythonToolLeases
  const policy = process.env.AI_POLICY_DOCUMENTS ? await loadPolicySnapshot(process.env.AI_POLICY_DOCUMENTS, session.sales.salesChannelId) : null
  const configured = vectorFromEnv()
  const execute = async () => {
    const checkpoint = checkpointFromEnv()
    if (checkpoint && !policy) { throw new AiError("configuration") }
    if (configured && !policy) { throw new AiError("configuration") }
    const manifest = configured && policy ? await configured.vector.assertFresh(policy) : null
    const vectorAuthority = configured && manifest ? { mode: configured.mode, indexGeneration: manifest.generation,
      policyGeneration: manifest.policyGeneration, modelId: manifest.modelId } : undefined
    const memory = await service.loadSessionMemory(session.id, credentials)
    const reservation = await service.reservePythonTurn({ ...commit, traceId, native: checkpoint !== null,
      sessionDigest: sha256(session), memoryDigest: memory ? sha256(memory) : null,
      contextDigest: turnContextDigest({ sessionId: session.id, sales: session.sales, state,
        configurationId: session.configurationId, promptVersion: session.promptVersion,
        policyGeneration: policy?.generation ?? null, vectorAuthority: vectorAuthority ?? null,
        memory: memory ?? null, checkpointRuntime: checkpoint?.runtimeVersion ?? null }) })
    const action = { sessionId: session.id, credentials, reservation }
    let authority: Authority | undefined
    try {
      authority = toolLeases.issue(session, credentials, traceId, policy, vectorAuthority, memory, reservation.deadlineAt)
      toolLeases.get(authority.leaseId).reservation = reservation
      const chat = {
        version: "python-chat-v1", traceId, message: input.message, sales: session.sales, state,
      } as const
      const execution = checkpoint && policy ? issueExecution({ session, authority, chat, requestId: input.requestId,
        policyGeneration: policy.generation, vectorAuthority, memory, ...checkpoint }) : undefined
      if (execution) { toolLeases.get(authority.leaseId).execution = execution }
      await service.dispatchPythonTurn(action)
      const dispatchSpan = trace.begin("dispatch")
      let result: Awaited<ReturnType<typeof callPython>>
      try { result = await callPython({ version: "python-medusa-v1", authority, ...(vectorAuthority ? { vectorAuthority } : {}),
        ...(execution ? { execution } : {}), ...(memory ? { memory } : {}), chat }, process.env.AI_PYTHON_URL ?? "", process.env.AI_SERVICE_TOKEN ?? "")
        trace.end("dispatch", dispatchSpan, { status: "ok" })
      } catch (error) {
        trace.end("dispatch", dispatchSpan, { status: "error", code: (error as { code?: unknown })?.code })
        throw error
      }
      const validationSpan = trace.begin("validation")
      const verifyStarted = Date.now()
      const verified = validatePythonResult(result, toolLeases.get(authority.leaseId), execution, checkpoint?.key)
      const lease = toolLeases.get(authority.leaseId)
      const shown = shownFrom(verified, lease.quotes, lease.sales.currency, await shownTraits(container, verified.productIds))
      const checked = shown ? { ...verified, nextState: { ...verified.nextState, shown } } : verified
      if (toolLeases.get(authority.leaseId).policyAttested && policy) {
        await assertPolicyFresh(policy, process.env.AI_POLICY_DOCUMENTS ?? "")
      }
      if (configured && policy) { await configured.vector.assertFresh(policy, vectorAuthority) }
      await readAiSessionWorkflow(container).run({ input: { sessionId: input.sessionId, ...credentials,
        allowedSalesChannelIds: input.allowedSalesChannelIds } })
      toolLeases.get(authority.leaseId)
      await service.assertSessionMemory(session.id, credentials, memory)
      await service.assertPythonTurn(action)
      trace.end("validation", validationSpan, { status: "ok" })
      // Medusa's own step in the panel: re-checking products, prices, citations and the session before saving.
      const verify = { agent: "medusa" as const, kind: "verify" as const, name: null, status: "ok" as const,
        ms: Math.min(60000, Date.now() - verifyStarted) }
      const shownSteps = checked.steps ? { ...checked, steps: [...checked.steps.slice(0, 23), verify] } : checked
      const commitSpan = trace.begin("commit")
      const committed = await service.commitTurn({ ...commit, result: shownSteps,
        reservation: { id: reservation.id, fence: reservation.fence }, ...(memory ? { memory } : {}) })
      trace.end("commit", commitSpan, { status: "ok" })
      trace.finish({ status: "ok", ...checked.usage })
      return committed
    } catch (error) {
      const parsed = AiErrorCodeSchema.safeParse((error as { code?: unknown })?.code)
      try { await service.failPythonTurn({ ...action, code: parsed.success ? parsed.data : "configuration" }) } catch {}
      trace.event("validation", { status: "error", code: parsed.success ? parsed.data : "configuration" })
      trace.finish({ status: "error", code: parsed.success ? parsed.data : "configuration" })
      throw error
    } finally { if (authority) { toolLeases.revoke(authority.leaseId) } }
  }
  try {
    return new StepResponse(configured ? await configured.vector.withLock({ salesChannelId: session.sales.salesChannelId, locale: "vi" }, execute) : await execute())
  } catch (error) {
    trace.event("reservation", { status: "error", code: (error as { code?: unknown })?.code })
    trace.finish({ status: "error", code: (error as { code?: unknown })?.code ?? "configuration" })
    throw error
  }
})

export const pythonAiTurnWorkflow = createWorkflow({ name: "ai-python-turn-workflow", store: false },
  (input: PythonTurnInput) => new WorkflowResponse(pythonAiTurnStep(input)))
