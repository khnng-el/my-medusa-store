"""Owned integration process only: real Medusa HTTP ports, explicitly scripted LLM."""

import asyncio
import json
import os
from pathlib import Path

from medusa_ai.api import create_app
from medusa_ai.bridge_contracts import BridgeRequest
from medusa_ai.errors import AiError
from medusa_ai.medusa_tools import MedusaTools
from medusa_ai.runtime import RunContext
from medusa_ai.testing import DemoTools, ScriptedProvider, demo_steps, response


def runtime(request: BridgeRequest) -> RunContext:
    tools = MedusaTools(
        os.environ["AI_MEDUSA_TOOL_URL"], os.environ["AI_MEDUSA_TOOL_TOKEN"], request
    )
    branch = "clarify" if request.chat.message == "clarify" else "product"
    steps = demo_steps(branch)
    if request.chat.message.startswith("get:"):
        product_id = request.chat.message.split(":", 1)[1]
        plan = json.loads(steps[0]["content"])
        plan["conditionsUpdate"] = {
            "terms": [],
            "attributes": {"size": None},
            "productIds": [product_id],
        }
        plan["resetConditions"] = True
        steps[0] = response(plan)
        steps[1] = response(
            calls=[{"id": "get1", "name": "catalog_get", "arguments": {"productIds": [product_id]}}]
        )
    if request.chat.message == "no-match":
        steps[0]["content"] = steps[0]["content"].replace('"ao"', '"nonexistentterm"')
    if request.chat.message == "failure":
        steps = [AiError("upstream")]
    if request.chat.message == "forged":
        steps[-1] = response(
            {
                "version": "advisor-evidence-v1",
                "mode": "recommend",
                "status": "selected",
                "products": [{"productId": "invented"}],
                "policy": {
                    "version": "support-evidence-v1",
                    "status": "insufficient",
                    "claims": [],
                },
            }
        )
    if request.chat.message == "slow":

        async def slow(_):
            await asyncio.sleep(2)
            return steps[1]

        steps = [slow]
    context = RunContext(
        provider=ScriptedProvider(steps),
        catalog=tools,
        commerce=tools,
        knowledge=DemoTools([], [], []),
        close_callback=tools.aclose,
    )

    async def close():
        await tools.aclose()
        with Path(os.environ["AI_TEST_TRACE_PATH"]).open("a") as out:
            out.write(
                json.dumps(
                    {"traceId": request.chat.trace_id, "trace": context.trace}, ensure_ascii=False
                )
                + "\n"
            )

    context.close_callback = close
    return context


app = create_app(service_token=os.environ["AI_SERVICE_TOKEN"], bridge_runtime_factory=runtime)
