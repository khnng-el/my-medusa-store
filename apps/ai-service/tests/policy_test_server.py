"""Loopback integration harness only: production wiring plus real HTTP model double."""

import asyncio
import json
import os
from pathlib import Path

import httpx
from fastapi import Request
from fastapi.responses import JSONResponse

from medusa_ai import production
from medusa_ai.ports import ModelRequest
from medusa_ai.production import create_production_app
from medusa_ai.prompts import PROMPTS
from medusa_ai.testing import demo_steps

TEST_URL = os.environ["AI_TEST_SELF_URL"]
OUTPUT = Path(os.environ["AI_TEST_TRACE_PATH"])
ATTEMPTS = {}


class EvidenceRunContext(production.RunContext):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        close = self.close_callback

        async def save_trace():
            try:
                if close:
                    await close()
            finally:
                with OUTPUT.with_name("policy-graph-traces.jsonl").open("a") as out:
                    out.write(json.dumps({"trace": self.trace}, ensure_ascii=False) + "\n")

        self.close_callback = save_trace


# Test harness instrumentation only; production keeps its normal RunContext.
production.RunContext = EvidenceRunContext


class LoopbackProviderTransport(httpx.AsyncBaseTransport):
    async def handle_async_request(self, request: httpx.Request) -> httpx.Response:
        url = str(request.url)
        marker = Path(os.environ["AI_TEST_POLICY_MARKER"])
        if url.endswith("/internal/ai/v1/tools") and marker.exists() and marker.read_text() == "block-attest":
            marker.write_text("blocked-attest")
            while marker.exists() and marker.read_text() == "blocked-attest":
                await asyncio.sleep(0.01)
        if url == "https://api.deepseek.com/chat/completions":
            url = TEST_URL + "/test/provider"
        async with httpx.AsyncClient(trust_env=False, follow_redirects=False, timeout=20) as client:
            # Only the local callback carries its service token; model double needs none.
            headers = dict(request.headers)
            headers.pop("host", None)
            if str(request.url).startswith("https://api.deepseek.com/"):
                headers.pop("authorization", None)
            return await client.request(request.method, url, content=request.content, headers=headers)


app = create_production_app(transport=LoopbackProviderTransport())


@app.post("/test/provider")
async def model_double(request: Request):
    wire = await request.json()
    messages = wire["messages"]
    role = next(role for role, prompt in PROMPTS.items() if messages[0]["content"] == prompt)
    message = json.loads(messages[-1]["content"]).get("message") if role == "coordinator" else None
    if message == "provider-auth-failure":
        return JSONResponse({"diagnostic": "test-only-private"}, status_code=401)
    if message == "rate-limit":
        ATTEMPTS[message] = ATTEMPTS.get(message, 0) + 1
        if ATTEMPTS[message] == 1:
            return JSONResponse({}, status_code=429)
    branch = message if message in {"combined", "product", "clarify"} else "policy"
    if role == "coordinator":
        result = demo_steps(branch)[0]
        plan = json.loads(result["content"])
        if branch in {"policy", "combined"}:
            plan["policyQuery"] = "hạt nhân lượng tử" if message == "no-source" else "Đổi trả?"
        result["content"] = json.dumps(plan, ensure_ascii=False)
    else:
        translated = []
        for item in messages:
            msg = {"role": item["role"], "content": item["content"]}
            if "tool_call_id" in item:
                msg["toolCallId"] = item["tool_call_id"]
            if "tool_calls" in item:
                msg["toolCalls"] = [{"id": c["id"], "name": c["function"]["name"],
                                     "arguments": json.loads(c["function"]["arguments"])} for c in item["tool_calls"]]
            translated.append(msg)
        model_request = ModelRequest(role, "integration-test", translated, [])
        if role == "support" and wire.get("tools"):
            marker = Path(os.environ["AI_TEST_POLICY_MARKER"])
            if marker.exists() and marker.read_text() == "block-support":
                marker.write_text("blocked-support")
                while marker.exists() and marker.read_text() == "blocked-support":
                    await asyncio.sleep(0.01)
            query = messages[-1]["content"]
            result = demo_steps("policy")[1]
            result["toolCalls"][0]["arguments"]["query"] = query
        elif role == "support":
            result = demo_steps("policy")[-1](model_request)
            # Marker controlled only by the integration test on an owned temp path.
            marker = Path(os.environ["AI_TEST_POLICY_MARKER"])
            mode = marker.read_text() if marker.exists() else ""
            if mode == "stale":
                file = Path(os.environ["AI_POLICY_DOCUMENTS"])
                data = json.loads(file.read_text())
                data["scopes"][0]["documents"][0].update(version="v2", text="Đổi trả trong 30 ngày.")
                file.write_text(json.dumps(data, ensure_ascii=False))
            if mode == "forged":
                evidence = json.loads(result["content"])
                evidence["claims"][0]["citation"]["version"] = "invented"
                result["content"] = json.dumps(evidence)
        elif role == "product":
            result = demo_steps("product")[2 if messages[-1]["role"] == "tool" else 1](model_request)
        else:
            result = demo_steps("product")[-1](model_request)
    with OUTPUT.open("a") as out:
        metadata = {"agent": role, "transport": "loopback-provider-HTTP-double"}
        if os.environ.get("AI_TEST_MEMORY_EVIDENCE") == "1":
            contexts = []
            for message in messages:
                try:
                    contexts.append(json.loads(message["content"]))
                except (ValueError, TypeError):
                    pass
            hints = [c for c in contexts if isinstance(c, dict) and "shoppingPreferences" in c]
            raw = json.dumps(messages)
            metadata.update(memoryHintPresent=bool(hints), identityExcluded=all(
                denied not in raw for denied in ["aipref_", "sourceTurn", "eventId", "@example.test", "Bearer "]),
                trustedCurrentSizePreserved=any(c.get("trustedConditions", {}).get("attributes", {}).get("size") == ["M"] for c in hints),
                preferredSizeConflictsWithCurrent=any(c["shoppingPreferences"].get("sizes") == ["L"] for c in hints))
            if os.environ.get("AI_TEST_MEMORY_CONTENT") == "1":
                # Opt-in test evidence: the preference values the model actually received (memory-python suite).
                metadata.update(hintPreferences=[c["shoppingPreferences"] for c in hints])
        out.write(json.dumps(metadata) + "\n")
    tool_calls = [{"id": c["id"], "type": "function", "function": {
        "name": c["name"], "arguments": json.dumps(c["arguments"], ensure_ascii=False),
    }} for c in result["toolCalls"]]
    return {"id": "chat-test", "model": "deepseek-flash", "choices": [{"finish_reason": result["finishReason"],
        "message": {"role": "assistant", "content": result["content"], "tool_calls": tool_calls}}],
        "usage": {"prompt_tokens": 3, "completion_tokens": 5}}
