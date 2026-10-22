from typing import TypedDict

from langgraph.graph import END, START, StateGraph
from langgraph.runtime import Runtime

from ..agents.coordinator import coordinate
from ..contracts import Branch, ChatRequest, ChatResult, CoordinatorPlan, utf16_length
from ..errors import AiError
from ..graph import (
    GraphState,
    advisor_node,
    compose_node,
    coordinator_node,
    finalize_node,
    instrument_node,
    product_node,
    product_node_b2,
    support_node,
    support_node_b2,
)
from ..runtime import RunContext
from .execution import NativeExecution
from .saver import SafeNativeSaver


class SafeGraphState(TypedDict, total=False):
    version: str
    next_step: str
    branch: Branch | None


async def recover_plan(branch: Branch, request: ChatRequest, context: RunContext) -> CoordinatorPlan:
    if branch == "policy":
        if not 1 <= utf16_length(request.message) <= 500:
            raise AiError("invalid_output")
        conditions = request.state.conditions
        return CoordinatorPlan(branch="policy", conditions=conditions,
            quantity=conditions.quantity or 1 if conditions else 1, policy_query=request.message, clarification=None)
    plan = await coordinate(request, context)
    if plan.branch != branch:
        raise AiError("invalid_output")
    return plan


async def execute_safe_graph(execution: NativeExecution, request: ChatRequest, context: RunContext) -> ChatResult:
    transient: GraphState = {"request": request}
    b2 = context.configuration_id == "B2"
    product_step = product_node_b2 if b2 else product_node
    support_step = support_node_b2 if b2 else support_node
    final_step = compose_node if b2 else advisor_node

    async def plan(state: SafeGraphState, runtime: Runtime[RunContext]) -> None:
        if "plan" not in transient:
            branch = state.get("branch")
            if branch is None:
                raise AiError("invalid_output")
            recovered = await recover_plan(branch, request, runtime.context)
            transient["plan"] = recovered
            if branch == "clarify":
                from ..contracts import AssistantAnswer
                transient["answer"] = AssistantAnswer(reply=recovered.clarification or "", product_ids=[], citations=[])

    async def products(runtime: Runtime[RunContext]) -> None:
        if "evidence" not in transient:
            transient.update(await product_step(transient, runtime))

    async def support(runtime: Runtime[RunContext]) -> None:
        transient.update(await support_step(transient, runtime))

    async def advice(runtime: Runtime[RunContext]) -> None:
        await products(runtime)
        support_done = "passages" in transient if b2 else "support_handoff" in transient
        if transient["plan"].branch == "combined" and not support_done:
            await support(runtime)
        transient.update(await final_step(transient, runtime))

    async def coordinator(state: SafeGraphState, runtime: Runtime[RunContext]) -> SafeGraphState:
        transient.update(await coordinator_node(transient, runtime))
        branch = transient["plan"].branch
        step = {"clarify": "revalidate_finalize", "policy": "retrieve_policy", "product": "retrieve_product", "combined": "retrieve_product"}[branch]
        return {"version": "checkpoint-progress-v1", "branch": branch, "next_step": step}

    async def product(state: SafeGraphState, runtime: Runtime[RunContext]) -> SafeGraphState:
        await plan(state, runtime)
        await products(runtime)
        return {"next_step": "retrieve_policy" if state["branch"] == "combined" else "revalidate_advisor"}

    async def policies(state: SafeGraphState, runtime: Runtime[RunContext]) -> SafeGraphState:
        await plan(state, runtime)
        if state["branch"] == "combined":
            await products(runtime)
        await support(runtime)
        return {"next_step": "revalidate_finalize" if state["branch"] == "policy" else "revalidate_advisor"}

    async def advisor(state: SafeGraphState, runtime: Runtime[RunContext]) -> SafeGraphState:
        await plan(state, runtime)
        await advice(runtime)
        return {"next_step": "revalidate_finalize"}

    async def finalize(state: SafeGraphState, runtime: Runtime[RunContext]) -> SafeGraphState:
        await plan(state, runtime)
        if "answer" not in transient:
            if state["branch"] == "policy":
                await support(runtime)
            elif state["branch"] in {"product", "combined"}:
                await advice(runtime)
        transient.update(await finalize_node(transient, runtime))
        return {"next_step": "revalidate_finalize"}

    graph = StateGraph(SafeGraphState, context_schema=RunContext)
    # Node names are part of the stored checkpoint schema (checkpoints/native.py), so B2 keeps the name `advisor`
    # for its compose stage and only changes what runs; observability gets no advisor span for it.
    for name, node in [("coordinator", coordinator), ("product", product), ("support", policies), ("advisor", advisor), ("finalize", finalize)]:
        graph.add_node(name, instrument_node("compose" if b2 and name == "advisor" else name, node))
    graph.add_edge(START, "coordinator")
    graph.add_conditional_edges("coordinator", lambda s: s["branch"],
        {"clarify": "finalize", "policy": "support", "product": "product", "combined": "product"})
    graph.add_conditional_edges("product", lambda s: s["branch"], {"product": "advisor", "combined": "support"})
    graph.add_conditional_edges("support", lambda s: s["branch"], {"policy": "finalize", "combined": "advisor"})
    graph.add_edge("advisor", "finalize")
    graph.add_edge("finalize", END)
    saver = SafeNativeSaver(execution)
    compiled = graph.compile(checkpointer=saver, name="medusa-safe-native-b2-v1" if b2 else "medusa-safe-native-v1")
    initial: SafeGraphState | None = None if execution.resumed else {"version": "checkpoint-progress-v1", "next_step": "coordinator", "branch": None}
    await compiled.ainvoke(initial, context=context, config={**saver.config(), "callbacks": [], "recursion_limit": 8})
    if "result" not in transient:
        raise AiError("invalid_output")
    return transient["result"]
