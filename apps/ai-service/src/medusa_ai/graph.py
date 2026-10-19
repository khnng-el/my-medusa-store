import asyncio
from contextlib import nullcontext
from functools import wraps
from typing import Any, TypedDict

from langgraph.graph import END, START, StateGraph
from langgraph.graph.state import CompiledStateGraph
from langgraph.runtime import Runtime
from langsmith import tracing_context

from .agents.advisor import advise
from .agents.coordinator import coordinate
from .agents.product import product_task
from .agents.support import answer_policy, retrieve_policy
from .contracts import (
    AssistantAnswer,
    ChatRequest,
    ChatResult,
    CoordinatorPlan,
    PolicyPassage,
    ProductEvidence,
)
from .errors import AiError
from .grounding import parse
from .handoff import Handoff, create_handoff, receive_handoff
from .prompts import PROMPT_VERSIONS
from .runtime import RunContext


class GraphState(TypedDict, total=False):
    request: ChatRequest
    plan: CoordinatorPlan
    evidence: ProductEvidence
    passages: list[PolicyPassage]
    answer: AssistantAnswer
    result: ChatResult
    product_parent: str
    product_handoff: Handoff
    support_parent: str
    support_handoff: Handoff


async def coordinator_node(state: GraphState, runtime: Runtime[RunContext]) -> GraphState:
    plan = await coordinate(state["request"], runtime.context)
    output: GraphState = {"plan": plan}
    if plan.branch == "clarify":
        output["answer"] = AssistantAnswer(
            reply=plan.clarification or "", product_ids=[], citations=[]
        )
    return output


async def product_node(state: GraphState, runtime: Runtime[RunContext]) -> GraphState:
    context, request, plan = runtime.context, state["request"], state["plan"]
    incoming = create_handoff("coordinator", "product", plan, request, context)
    evidence = await product_task(plan, request, context)
    outgoing = create_handoff(
        "product",
        "advisor",
        plan,
        request,
        context,
        facts=evidence.facts,
        quotes=evidence.quotes,
        parent_task_id=incoming.task_id,
    )
    return {"evidence": evidence, "product_parent": incoming.task_id, "product_handoff": outgoing}


async def support_node(state: GraphState, runtime: Runtime[RunContext]) -> GraphState:
    context, request, plan = runtime.context, state["request"], state["plan"]
    incoming = create_handoff("coordinator", "support", plan, request, context)
    if plan.branch == "policy":
        answer, passages = await answer_policy(plan.policy_query or "", request, context)
        create_handoff(
            "support",
            "coordinator",
            plan,
            request,
            context,
            passages=passages,
            parent_task_id=incoming.task_id,
        )
        return {"answer": answer, "passages": passages}
    passages = await retrieve_policy({"query": plan.policy_query, "limit": 3}, request, context)
    outgoing = create_handoff(
        "support",
        "advisor",
        plan,
        request,
        context,
        passages=passages,
        parent_task_id=incoming.task_id,
    )
    return {"passages": passages, "support_parent": incoming.task_id, "support_handoff": outgoing}


async def advisor_node(state: GraphState, runtime: Runtime[RunContext]) -> GraphState:
    handoff = receive_handoff(
        state["product_handoff"],
        "product",
        "advisor",
        state["plan"],
        state["request"],
        runtime.context,
        state["product_parent"],
    )
    evidence = ProductEvidence(facts=handoff.evidence.facts, quotes=handoff.evidence.quotes)
    passages: list[PolicyPassage] = []
    if state["plan"].branch == "combined":
        support = receive_handoff(
            state["support_handoff"],
            "support",
            "advisor",
            state["plan"],
            state["request"],
            runtime.context,
            state["support_parent"],
        )
        passages = support.evidence.passages
    return {
        "answer": await advise(
            evidence,
            passages,
            state["plan"],
            state["request"],
            runtime.context,
        )
    }


async def finalize_node(state: GraphState, runtime: Runtime[RunContext]) -> GraphState:
    request, answer, plan, context = (
        state["request"],
        state["answer"],
        state["plan"],
        runtime.context,
    )
    if not context.budget.remaining_seconds():
        raise AiError("timeout")
    history = [
        *(t.wire() for t in request.state.history),
        {"role": "user", "content": request.message},
        {"role": "assistant", "content": answer.reply},
    ][-12:]
    result = parse(
        ChatResult,
        {
            **answer.wire(),
            "traceId": request.trace_id,
            "nextState": {
                "conditions": plan.conditions.wire() if plan.conditions else None,
                "history": history,
            },
            "usage": context.budget.summary().wire(),
        },
    )
    context.record(
        "validation",
        "coordinator",
        PROMPT_VERSIONS["coordinator"],
        status="ok",
        durationMs=0,
        branch=plan.branch,
    )
    return {"result": result}


def instrument_node(role: str, node: Any) -> Any:
    @wraps(node)
    async def observed(state: GraphState, runtime: Runtime[RunContext]) -> GraphState:
        trace = runtime.context.observability_trace
        with trace.stage(role) if trace else nullcontext():
            result: GraphState = await node(state, runtime)
            return result
    return observed


def build_graph() -> CompiledStateGraph[GraphState, RunContext, GraphState, GraphState]:
    graph = StateGraph(GraphState, context_schema=RunContext)
    graph.add_node("coordinator", instrument_node("coordinator", coordinator_node))
    graph.add_node("product", instrument_node("product", product_node))
    graph.add_node("support", instrument_node("support", support_node))
    graph.add_node("advisor", instrument_node("advisor", advisor_node))
    graph.add_node("finalize", instrument_node("finalize", finalize_node))
    graph.add_edge(START, "coordinator")
    graph.add_conditional_edges(
        "coordinator",
        lambda s: s["plan"].branch,
        {"clarify": "finalize", "product": "product", "policy": "support", "combined": "product"},
    )
    graph.add_conditional_edges(
        "product", lambda s: s["plan"].branch, {"product": "advisor", "combined": "support"}
    )
    graph.add_conditional_edges(
        "support", lambda s: s["plan"].branch, {"policy": "finalize", "combined": "advisor"}
    )
    graph.add_edge("advisor", "finalize")
    graph.add_edge("finalize", END)
    return graph.compile(name="medusa-python-multi-agent-v1")


async def run_chat(value: Any, context: RunContext) -> ChatResult:
    request = parse(ChatRequest, value, "invalid_input")
    if context.started:
        raise AiError("configuration")
    context.started = True
    owns_trace = context.observability is not None and context.observability_trace is None
    if owns_trace and context.observability:
        context.observability_trace = context.observability.start(request.trace_id, bridged=False)
    telemetry_error: BaseException | None = None
    try:
        with tracing_context(enabled=False, parent=False):
            async with asyncio.timeout(context.budget.remaining_seconds()):
                if context.execution is not None:
                    return await context.execution.execute(request, context)
                output = await build_graph().ainvoke(
                    {"request": request},
                    context=context,
                    config={"recursion_limit": 8, "callbacks": []},
                )
        return parse(ChatResult, output["result"])
    except TimeoutError:
        telemetry_error = AiError("timeout")
        context.record(
            "validation",
            "coordinator",
            PROMPT_VERSIONS["coordinator"],
            status="error",
            code="timeout",
            durationMs=0,
        )
        raise AiError("timeout") from None
    except Exception as error:
        safe = error if isinstance(error, AiError) else AiError("invalid_output")
        telemetry_error = safe
        context.record(
            "validation",
            "coordinator",
            PROMPT_VERSIONS["coordinator"],
            status="error",
            code=safe.code,
            durationMs=0,
        )
        raise safe from None
    finally:
        if owns_trace and context.observability_trace:
            context.observability_trace.finish(error=telemetry_error, usage=context.budget.summary().wire())
