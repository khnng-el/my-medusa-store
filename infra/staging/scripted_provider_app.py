"""STAGING HARNESS ONLY: production wiring plus a scripted HTTP model double.

Every model call that would go to api.deepseek.com is answered by /test/provider in this same process using
the repository's scripted demo steps. Replies are scripted, not live model output. Medusa tool callbacks use the
normal loopback HTTP transport and service token.
"""

import asyncio
import json

import httpx
from fastapi import Request, Response

from medusa_ai.ports import ModelRequest
from medusa_ai.production import create_production_app
from medusa_ai.prompts import PROMPTS
from medusa_ai.testing import demo_steps

SELF = "http://127.0.0.1:9100"
BRANCHES = {"combined", "product", "clarify"}
SLOW_SECONDS = 6  # message "slow" = product branch with a delayed coordinator reply (restart/fault drills)


class ScriptedTransport(httpx.AsyncBaseTransport):
    async def handle_async_request(self, request: httpx.Request) -> httpx.Response:
        url = str(request.url)
        headers = dict(request.headers)
        headers.pop("host", None)
        if url == "https://api.deepseek.com/chat/completions":
            url = SELF + "/test/provider"
            headers.pop("authorization", None)
        async with httpx.AsyncClient(trust_env=False, follow_redirects=False, timeout=20) as client:
            return await client.request(request.method, url, content=request.content, headers=headers)


app = create_production_app(transport=ScriptedTransport())


@app.middleware("http")
async def label_scripted_mode(request, call_next):
    """Every readiness answer says the model is scripted, so a fallback demo cannot be mistaken for a live provider."""
    response = await call_next(request)
    response.headers["X-Provider-Mode"] = "scripted"
    if request.url.path == "/readyz":
        body = b"".join([chunk async for chunk in response.body_iterator])
        payload = json.loads(body)
        payload["mode"] = "scripted"
        payload["providerValidation"] = "scripted"
        headers = {k: v for k, v in response.headers.items() if k.lower() != "content-length"}
        return Response(json.dumps(payload).encode(), status_code=response.status_code, headers=headers, media_type="application/json")
    return response


print(json.dumps({"mode": "scripted", "note": "model replies are scripted, not live"}), flush=True)


@app.post("/test/provider")
async def model_double(request: Request):
    wire = await request.json()
    messages = wire["messages"]
    role = next(role for role, prompt in PROMPTS.items() if messages[0]["content"] == prompt)
    message = json.loads(messages[-1]["content"]).get("message") if role == "coordinator" else None
    if message == "slow":
        await asyncio.sleep(SLOW_SECONDS)
        message = "product"
    branch = message if message in BRANCHES else "policy"
    policy_query = message[len("policy:"):].strip() if message and message.startswith("policy:") else None  # message "policy:<q>" = policy branch with query <q>
    if role == "coordinator":
        result = demo_steps(branch)[0]
        if policy_query:
            plan = json.loads(result["content"])
            plan["policyQuery"] = policy_query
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
        model_request = ModelRequest(role, "staging-scripted", translated, [])
        if role == "support" and wire.get("tools"):
            result = demo_steps("policy")[1]
            result["toolCalls"][0]["arguments"]["query"] = messages[-1]["content"]
        elif role == "support":
            result = demo_steps("policy")[-1](model_request)
        elif role == "product":
            result = demo_steps("product")[2 if messages[-1]["role"] == "tool" else 1](model_request)
        else:
            result = demo_steps("product")[-1](model_request)
    print(json.dumps({"scriptedModelCall": role, "branch": branch if role == "coordinator" else None}), flush=True)
    tool_calls = [{"id": c["id"], "type": "function", "function": {
        "name": c["name"], "arguments": json.dumps(c["arguments"], ensure_ascii=False),
    }} for c in result["toolCalls"]]
    return {"id": "chat-staging", "model": "deepseek-flash", "choices": [{"finish_reason": result["finishReason"],
        "message": {"role": "assistant", "content": result["content"], "tool_calls": tool_calls}}],
        "usage": {"prompt_tokens": 3, "completion_tokens": 5}}
