"""Run four graph branches offline with explicit demo evidence and new output artifacts."""

import argparse
import asyncio
import hashlib
import importlib.metadata
import json
import platform
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

from .graph import run_chat
from .prompts import PROMPT_VERSIONS
from .runtime import RunContext
from .testing import DemoTools, ScriptedProvider, demo_steps


async def build_report() -> dict[str, Any]:
    sales = {"regionId": "reg1", "salesChannelId": "sc1", "currency": "VND"}
    ref = {
        "sourceId": "catalog",
        "version": "v1",
        "observedAt": "2026-10-07T00:00:00Z",
        "demo": True,
    }
    facts = [
        {
            "productId": "p1",
            "variantIds": ["v1"],
            "title": "Áo cotton",
            "attributes": {"size": "M", "color": None},
            "evidence": ref,
        }
    ]
    quotes = [
        {
            "productId": "p1",
            "variantId": "v1",
            "amount": "500000",
            "currency": "VND",
            "quantity": 2,
            "availability": "unknown",
            "evidence": {**ref, "sourceId": "commerce"},
        }
    ]
    passages = [
        {
            "sourceId": "policy",
            "version": "v1",
            "passageId": "returns",
            "text": "Đổi trả trong 14 ngày, hàng chưa dùng và còn nhãn.",
            "demo": True,
        }
    ]
    records = []
    for branch in ["clarify", "product", "policy", "combined"]:
        tools = DemoTools(facts, quotes, passages)
        runtime = RunContext(
            provider=ScriptedProvider(demo_steps(branch)),
            catalog=tools,
            commerce=tools,
            knowledge=tools,
        )
        request = {
            "version": "python-chat-v1",
            "message": "Tìm áo size M, mua 2 chiếc và hỏi đổi trả",
            "traceId": f"py01_{branch}",
            "sales": sales,
            "state": {"conditions": None, "history": []},
        }
        result = await run_chat(request, runtime)
        records.append(
            {
                "branch": branch,
                "request": request,
                "result": result.wire(),
                "trace": runtime.trace,
                "semanticAudit": "pending",
            }
        )
    source = Path(__file__).parent
    hashes = {
        str(p.relative_to(source)): hashlib.sha256(p.read_bytes()).hexdigest()
        for p in sorted(source.rglob("*.py"))
    }
    return {
        "version": "py01-smoke-v1",
        "createdAt": datetime.now(UTC).isoformat(),
        "level": "real-langgraph-scripted-model-test-double-tools",
        "cases": len(records),
        "llmApiCalls": 0,
        "heldOutRead": False,
        "devCatalogWrites": 0,
        "pythonVersion": platform.python_version(),
        "packages": {
            p: importlib.metadata.version(p)
            for p in ["langgraph", "fastapi", "pydantic", "langsmith"]
        },
        "promptVersions": PROMPT_VERSIONS,
        "sourceHashes": hashes,
        "records": records,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--output",
        type=Path,
        required=True,
        help="New artifact path; existing files are never overwritten",
    )
    args = parser.parse_args()
    report = asyncio.run(build_report())
    args.output.parent.mkdir(parents=True, exist_ok=True)
    with args.output.open("x") as output:
        json.dump(report, output, ensure_ascii=False, indent=2)
        output.write("\n")
    print(
        json.dumps(
            {
                "cases": report["cases"],
                "level": report["level"],
                "llmApiCalls": 0,
                "output": str(args.output),
            }
        )
    )


if __name__ == "__main__":
    main()
