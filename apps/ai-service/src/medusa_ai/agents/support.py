import json
import time

from ..contracts import (
    AssistantAnswer,
    ChatRequest,
    KnowledgeRetrieve,
    PolicyPassage,
    SupportEvidence,
    ToolCall,
)
from ..errors import AiError
from ..grounding import assert_passages, parse, render_support
from ..ports import ModelRequest
from ..prompts import PROMPT_VERSIONS, PROMPTS
from ..runtime import RunContext, call_model, parse_json, require_final

TOOL = {
    "name": "knowledge_retrieve",
    "description": "Retrieve policy sources; scope fixed by server.",
    "parameters": KnowledgeRetrieve.model_json_schema(by_alias=True),
}
NO_SOURCE = "Chưa có nguồn chính sách demo phù hợp để xác minh câu hỏi này. Bạn có thể nêu rõ nội dung cần hỏi hoặc cung cấp chính sách sau."


def assert_scope(request: ChatRequest, context: RunContext) -> None:
    scope = context.knowledge.scope
    if scope is not None and (
        set(scope) != {"salesChannelId", "locale"}
        or scope["salesChannelId"] != request.sales.sales_channel_id
        or scope["locale"] != "vi"
    ):
        raise AiError("configuration")


async def retrieve_policy(
    arguments: object, request: ChatRequest, context: RunContext
) -> list[PolicyPassage]:
    assert_scope(request, context)
    args = parse(KnowledgeRetrieve, arguments, "invalid_input")
    start = time.monotonic()
    await context.reserve("tool")
    try:
        passages = assert_passages(await context.knowledge.retrieve(args.query, args.limit))
        if len(passages) > args.limit:
            raise AiError("invalid_output")
        if context.knowledge.scope is None and any(not p.demo for p in passages):
            raise AiError("configuration")
        context.record(
            "tool",
            "support",
            PROMPT_VERSIONS["support"],
            status="ok",
            durationMs=(time.monotonic() - start) * 1000,
            tool="knowledge_retrieve",
        )
        return passages
    except Exception as error:
        safe = error if isinstance(error, AiError) else AiError("invalid_output")
        context.record(
            "tool",
            "support",
            PROMPT_VERSIONS["support"],
            status="error",
            durationMs=(time.monotonic() - start) * 1000,
            tool="knowledge_retrieve",
            code=safe.code,
        )
        raise safe from None


async def answer_policy(
    query: str, request: ChatRequest, context: RunContext
) -> tuple[AssistantAnswer, list[PolicyPassage]]:
    assert_scope(request, context)
    messages = [
        {"role": "system", "content": PROMPTS["support"]},
        {
            "role": "system",
            "content": json.dumps(
                {"outputSchema": SupportEvidence.model_json_schema(by_alias=True)}
            ),
        },
        {"role": "user", "content": query},
    ]
    if context.tool_selection == "server":
        # Server tool selection: retrieve with the Coordinator's policy query, as combined turns already do.
        call = ToolCall.model_validate(
            {"id": "server_knowledge_retrieve", "name": "knowledge_retrieve", "arguments": {"query": query, "limit": 3}}
        )
        content: str | None = None
    else:
        response = await call_model(
            ModelRequest("support", PROMPT_VERSIONS["support"], messages, [TOOL]), context
        )
        if any(t.name != "knowledge_retrieve" for t in response.tool_calls):
            raise AiError("invalid_tool")
        if len(response.tool_calls) != 1:
            raise AiError("invalid_response")
        call = response.tool_calls[0]
        content = response.content
    parse_json(json.dumps(call.arguments))
    passages = await retrieve_policy(call.arguments, request, context)
    if not passages:
        context.record(
            "validation",
            "support",
            PROMPT_VERSIONS["support"],
            status="ok",
            durationMs=0,
            supportStatus="no-source",
            claimCount=0,
        )
        return AssistantAnswer(reply=NO_SOURCE, product_ids=[], citations=[]), passages
    final = await call_model(
        ModelRequest(
            "support",
            PROMPT_VERSIONS["support"],
            [
                *messages,
                {"role": "assistant", "content": content, "toolCalls": [call.wire()]},
                {
                    "role": "tool",
                    "toolCallId": call.id,
                    "content": json.dumps([p.wire() for p in passages], ensure_ascii=False),
                },
            ],
            [],
        ),
        context,
    )
    result = render_support(require_final(final), passages)
    context.record(
        "validation",
        "support",
        PROMPT_VERSIONS["support"],
        status="ok",
        durationMs=0,
        supportStatus=result["status"],
        claimCount=result["claimCount"],
    )
    return parse(AssistantAnswer, result["answer"]), passages
