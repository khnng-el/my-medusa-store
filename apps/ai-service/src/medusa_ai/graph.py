import asyncio
from contextlib import nullcontext
from functools import wraps
from typing import Any, TypedDict

from langgraph.graph import END, START, StateGraph
from langgraph.graph.state import CompiledStateGraph
from langgraph.runtime import Runtime
from langsmith import tracing_context

from .agents.advisor import advise
from .agents.compose import compose_without_advisor
from .agents.coordinator import coordinate
from .agents.product import product_task
from .agents.support import answer_policy, retrieve_policy
from .compare import compare_note, searched_line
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
    if plan.notice and plan.branch in {"product", "combined"}:
        answer = parse(AssistantAnswer, {**answer.wire(), "reply": f"{plan.notice}\n\n{answer.reply}"})
    history = [
        *(t.wire() for t in request.state.history),
        {"role": "user", "content": request.message},
        {"role": "assistant", "content": answer.reply},
    ][-12:]
    result = parse(
        ChatResult,
        {
            **answer.wire(),
            "steps": steps_of(context.trace),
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


def steps_of(trace: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """The turn's steps for display: model and tool calls, server rules, the route and the composer, in order."""
    steps: list[dict[str, Any]] = []
    for record in trace:
        stage, agent = record.get("stage"), record.get("agent")
        ms = int(min(60000, max(0, round(float(record.get("durationMs") or 0)))))
        status = "ok" if record.get("status") == "ok" else "error"
        if stage == "model":
            steps.append({"agent": agent, "kind": "model", "name": None, "ms": ms, "status": status})
        elif stage == "tool":
            steps.append({"agent": agent, "kind": "tool", "name": record.get("tool"), "ms": ms, "status": status})
        elif stage == "rule":
            # Rules run by the coordinator, except the comparison paragraph, which the composer writes.
            owner = "compose" if record.get("rule") == "compare" else "coordinator"
            steps.append({"agent": owner, "kind": "rule", "name": record.get("rule"), "ms": 0, "status": "ok"})
        elif stage == "routing":
            steps.append({"agent": "coordinator", "kind": "route", "name": record.get("branch"), "ms": 0, "status": "ok"})
        elif stage == "validation" and "adviceStatus" in record:
            steps.append({"agent": "compose", "kind": "compose", "name": record["adviceStatus"].replace("-", "_"),
                          "ms": 0, "status": "ok"})
    return steps[:24]


def instrument_node(role: str, node: Any) -> Any:
    @wraps(node)
    async def observed(state: GraphState, runtime: Runtime[RunContext]) -> GraphState:
        trace = runtime.context.observability_trace
        with trace.stage(role) if trace else nullcontext():
            result: GraphState = await node(state, runtime)
            return result
    return observed


async def product_node_b2(state: GraphState, runtime: Runtime[RunContext]) -> GraphState:
    context, request, plan = runtime.context, state["request"], state["plan"]
    create_handoff("coordinator", "product", plan, request, context)
    return {"evidence": await product_task(plan, request, context)}


async def support_node_b2(state: GraphState, runtime: Runtime[RunContext]) -> GraphState:
    # Policy-only turns are identical to B1; combined turns only retrieve (the composer attaches the passages).
    if state["plan"].branch == "policy":
        return await support_node(state, runtime)
    context, request, plan = runtime.context, state["request"], state["plan"]
    create_handoff("coordinator", "support", plan, request, context)
    passages = await retrieve_policy({"query": plan.policy_query, "limit": 3}, request, context)
    return {"passages": passages}


async def compose_node(state: GraphState, runtime: Runtime[RunContext]) -> GraphState:
    context, request, plan = runtime.context, state["request"], state["plan"]
    if plan.conditions is None:
        raise AiError("invalid_input")
    rendered = compose_without_advisor(
        state["evidence"],
        plan.conditions,
        request.sales,
        state.get("passages", []),
        plan.branch == "combined",
    )
    context.record(
        "validation",
        "coordinator",
        PROMPT_VERSIONS["coordinator"],
        status="ok",
        durationMs=0,
        adviceStatus=rendered["status"],
        selectionCount=rendered["selectionCount"],
    )
    answer = parse(AssistantAnswer, rendered["answer"])
    # "So sánh cái 1 và 2": a grounded comparison paragraph before the cards (vi-compare-v1).
    note = compare_note(state["evidence"], answer.product_ids, plan.conditions) if len(plan.conditions.product_ids) > 1 else None
    if note:
        context.record("rule", "coordinator", PROMPT_VERSIONS["coordinator"], status="ok", durationMs=0, rule="compare")
    elif not answer.product_ids and not plan.conditions.product_ids:
        note = searched_line(plan.conditions)  # nothing found: say what was searched, so it is clear what to loosen
        if note and not state["evidence"].facts:
            # The store has nothing matching: say so, instead of the generic "not enough evidence" line.
            answer = parse(AssistantAnswer, {**answer.wire(), "reply": "Cửa hàng chưa có sản phẩm nào khớp đủ các điều kiện này. "
                                                                       "Bạn thử nới màu, size, ngân sách hoặc đổi loại hàng."})
    if note:
        answer = parse(AssistantAnswer, {**answer.wire(), "reply": f"{note}\n\n{answer.reply}"})
    return {"answer": answer}


def build_graph(
    configuration: Any = "B1",
) -> CompiledStateGraph[GraphState, RunContext, GraphState, GraphState]:
    if configuration not in {"B1", "B2"}:
        raise AiError("configuration")
    b2 = configuration == "B2"
    graph = StateGraph(GraphState, context_schema=RunContext)
    graph.add_node("coordinator", instrument_node("coordinator", coordinator_node))
    graph.add_node("product", instrument_node("product", product_node_b2 if b2 else product_node))
    graph.add_node("support", instrument_node("support", support_node_b2 if b2 else support_node))
    final_stage = "compose" if b2 else "advisor"
    graph.add_node(
        final_stage,
        instrument_node(final_stage, compose_node if b2 else advisor_node),
    )
    graph.add_node("finalize", instrument_node("finalize", finalize_node))
    graph.add_edge(START, "coordinator")
    graph.add_conditional_edges(
        "coordinator",
        lambda s: s["plan"].branch,
        {"clarify": "finalize", "product": "product", "policy": "support", "combined": "product"},
    )
    graph.add_conditional_edges(
        "product", lambda s: s["plan"].branch, {"product": final_stage, "combined": "support"}
    )
    graph.add_conditional_edges(
        "support", lambda s: s["plan"].branch, {"policy": "finalize", "combined": final_stage}
    )
    graph.add_edge(final_stage, "finalize")
    graph.add_edge("finalize", END)
    return graph.compile(name="medusa-python-multi-agent-b2-v1" if b2 else "medusa-python-multi-agent-v1")


async def run_chat(value: Any, context: RunContext) -> ChatResult:
    request = parse(ChatRequest, value, "invalid_input")
    if context.started:
        raise AiError("configuration")
    context.started = True
    owns_trace = context.observability is not None and context.observability_trace is None
    if owns_trace and context.observability:
        context.observability_trace = context.observability.start(request.trace_id, bridged=False)
    if context.observability_trace:
        context.observability_trace.configuration_id = context.configuration_id
    telemetry_error: BaseException | None = None
    try:
        with tracing_context(enabled=False, parent=False):
            async with asyncio.timeout(context.budget.remaining_seconds()):
                if context.execution is not None:
                    return await context.execution.execute(request, context)
                output = await build_graph(context.configuration_id).ainvoke(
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
