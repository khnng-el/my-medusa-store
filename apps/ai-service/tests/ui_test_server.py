"""Owned browser E2E only: real graph/Medusa ports with an explicit scripted LLM."""

import asyncio
import json
import os
from pathlib import Path

from fastapi import Request
from fastapi.responses import JSONResponse

from medusa_ai.api import create_app
from medusa_ai.bridge_contracts import BridgeRequest
from medusa_ai.errors import AiError
from medusa_ai.medusa_tools import MedusaTools
from medusa_ai.policy_snapshot import PolicyRegistry
from medusa_ai.production import BridgeKnowledge
from medusa_ai.runtime import RunContext
from medusa_ai.testing import ScriptedProvider, demo_steps, response

counts = {"deliveries": 0, "models": 0}


def runtime(request: BridgeRequest) -> RunContext:
    tools = MedusaTools(
        os.environ["AI_MEDUSA_TOOL_URL"], os.environ["AI_MEDUSA_TOOL_TOKEN"], request
    )
    message = request.chat.message
    branch = "policy" if "đổi trả" in message.lower() else "product"
    steps = demo_steps(branch)
    if branch == "product":
        plan = json.loads(steps[0]["content"])
        if message == "không tìm thấy":
            plan["conditionsUpdate"]["terms"] = ["nonexistentterm"]
        if "tiếp" in message.lower():
            plan["conditionsUpdate"] = {}
            plan["quantity"] = None
        if "so sánh" in message.lower():
            plan["conditionsUpdate"]["attributes"] = {"size": None}
            plan["conditionsUpdate"]["terms"] = ["ao"]
            plan["resetConditions"] = True
            original = steps[-1]

            def compare(value):
                result = original(value)
                data = json.loads(result["content"])
                data["mode"] = "compare"
                return response(data)

            steps[-1] = compare
        steps[0] = response(plan)
    if message == "lỗi thử nghiệm":
        steps = [AiError("upstream")]
    if message == "kiểm tra html":
        steps = demo_steps("clarify")
        plan = json.loads(steps[0]["content"])
        plan["clarification"] = (
            '<img src=x onerror="window.uiInjected=1"> javascript:alert(1) https://evil.test'
        )
        steps[0] = response(plan)
    original_provider = ScriptedProvider(steps)
    counts["deliveries"] += 1

    class Provider:
        async def complete(self, value):
            counts["models"] += 1
            if message == "chờ xử lý" and counts["models"]:
                await asyncio.sleep(0.6)
            return await original_provider.complete(value)

    snapshot = PolicyRegistry.from_file(Path(os.environ["AI_POLICY_DOCUMENTS"])).snapshot(
        request.chat.sales.sales_channel_id
    )
    context = RunContext(
        provider=Provider(),
        catalog=tools,
        commerce=tools,
        knowledge=BridgeKnowledge(snapshot, tools, request.chat.sales),
        memory=request.memory,
    )

    async def close():
        await tools.aclose()
        with Path(os.environ["AI_TEST_TRACE_PATH"]).open("a") as out:
            out.write(json.dumps({"trace": context.trace}) + "\n")

    context.close_callback = close
    return context


app = create_app(service_token=os.environ["AI_SERVICE_TOKEN"], bridge_runtime_factory=runtime)


@app.get("/test/counts")
async def read_counts(request: Request):
    if request.headers.get("authorization") != f"Bearer {os.environ['AI_SERVICE_TOKEN']}":
        return JSONResponse({}, status_code=401)
    return counts.copy()
