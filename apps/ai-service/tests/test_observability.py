import asyncio
import json
import time

import httpx
import pytest
from test_graph import make_runtime as demo_context
from test_graph import request_data as demo_request

from medusa_ai.errors import AiError
from medusa_ai.graph import run_chat
from medusa_ai.observability import Observability, TelemetryConfig, error_group, trace_id


@pytest.mark.parametrize("branch", ["clarify", "product", "policy", "combined"])
async def test_graph_metadata_has_real_roles_and_parentage_without_changing_calls(branch):
    payloads = []

    async def receive(request):
        payloads.append(json.loads(request.content))
        return httpx.Response(200, json={})

    observer = Observability(
        TelemetryConfig("http://127.0.0.1:13090", "test-public", "test-secret"),
        transport=httpx.MockTransport(receive),
    )
    context = demo_context(branch)
    context.observability = observer
    request = demo_request()
    result = await run_chat(request, context)
    await observer.aclose()
    assert len(payloads) == 1
    spans = payloads[0]["resourceSpans"][0]["scopeSpans"][0]["spans"]
    root = next(s for s in spans if s["name"] == "python.turn")
    assert all(s["traceId"] == trace_id(result.trace_id) for s in spans)
    nodes = [s for s in spans if s["name"].startswith("agent.")]
    assert {s["name"] for s in nodes} >= {"agent.coordinator"}
    if branch == "combined":
        assert {s["name"] for s in nodes} >= {"agent.product", "agent.support", "agent.advisor"}
    assert all(s["parentSpanId"] == root["spanId"] for s in nodes)
    models = [s for s in spans if s["name"] == "model"]
    assert len(models) == result.usage.model_calls
    ids = {s["spanId"] for s in spans}
    assert all(s["parentSpanId"] in ids for s in models)
    raw = json.dumps(payloads)
    assert request["message"] not in raw
    assert "content" not in raw and "passageId" not in raw and "salesChannelId" not in raw
    assert "unknown" in raw


def test_default_off_even_with_ambient_cloud_keys_and_bad_configuration():
    assert (
        TelemetryConfig.load(
            {"LANGFUSE_SECRET_KEY": "secret", "LANGFUSE_BASE_URL": "https://cloud.langfuse.com"}
        )
        is None
    )
    assert (
        TelemetryConfig.load(
            {"AI_TELEMETRY_MODE": "metadata", "AI_LANGFUSE_URL": "https://cloud.langfuse.com"}
        )
        is None
    )
    assert (
        TelemetryConfig.load(
            {
                "AI_TELEMETRY_MODE": "metadata",
                "AI_LANGFUSE_URL": "http://127.0.0.1:13090",
                "AI_LANGFUSE_PUBLIC_KEY": "p",
                "AI_LANGFUSE_SECRET_KEY": "s",
            }
        )
        is not None
    )
    for bad in [
        "http://user:password@127.0.0.1:13090",
        "http://127.0.0.1:13090?secret",
        "http://localhost:13090",
        "http://127.0.0.1:13090/path",
    ]:
        assert (
            TelemetryConfig.load(
                {
                    "AI_TELEMETRY_MODE": "metadata",
                    "AI_LANGFUSE_URL": bad,
                    "AI_LANGFUSE_PUBLIC_KEY": "p",
                    "AI_LANGFUSE_SECRET_KEY": "s",
                }
            )
            is None
        )


async def test_untrusted_metadata_and_exception_are_never_exported():
    payloads = []

    async def receive(request):
        payloads.append(json.loads(request.content))
        return httpx.Response(200, json={})

    observer = Observability(
        TelemetryConfig("http://127.0.0.1:13090", "test-public", "test-secret"),
        transport=httpx.MockTransport(receive),
    )
    trace = observer.start("random-correlation")
    with trace.stage("coordinator"):
        trace.record(
            "model",
            "coordinator",
            "provider-key",
            status="password",
            model="private-user@example.test",
            message="secret-question",
            token="Bearer secret",
            code="raw-sensitive-exception",
            durationMs=float("inf"),
            inputTokens=-1,
            customerId="cust_private",
            tool={"password": "secret"},
        )
    trace.finish(error=RuntimeError("postgres://private@db/secret"))
    await observer.aclose()
    raw = json.dumps(payloads)
    for denied in [
        "provider-key",
        "password",
        "@example.test",
        "secret-question",
        "Bearer",
        "raw-sensitive",
        "cust_private",
        "postgres://",
        "Infinity",
    ]:
        assert denied not in raw
    assert "runtime" in raw


async def test_export_timeout_drop_and_shutdown_do_not_rerun_business():
    async def slow(request):
        await asyncio.sleep(10)
        return httpx.Response(200, json={})

    observer = Observability(
        TelemetryConfig("http://127.0.0.1:13090", "p", "s", timeout=0.01, queue_size=1),
        transport=httpx.MockTransport(slow),
    )
    context = demo_context("clarify")
    context.observability = observer
    result = await run_chat(demo_request(), context)
    for _ in range(5):
        observer.start("another-id").finish()
    start = time.monotonic()
    await observer.aclose()
    assert time.monotonic() - start < 0.5
    assert result.usage.model_calls == 1
    assert observer.counters["dropped"] > 0
    assert observer.counters["exporter_timeout"] > 0


@pytest.mark.parametrize("status", [401, 429, 500, 302])
async def test_rejected_export_has_no_retry_or_sensitive_error(status):
    observer = Observability(
        TelemetryConfig("http://127.0.0.1:13090", "p", "s"),
        transport=httpx.MockTransport(
            lambda r: httpx.Response(status, text="Bearer private payload")
        ),
    )
    observer.start("id").finish()
    await observer.aclose()
    assert observer.counters["exporter_rejected"] == 1
    assert observer.counters["exported"] == 0
    assert "private" not in json.dumps(observer.snapshot())


@pytest.mark.parametrize(
    "stage,code,want",
    [
        ("model", "auth", "auth"),
        ("model", "network", "model"),
        ("tool", "network", "tool"),
        ("validation", "invalid_response", "data"),
        ("request", "invalid_input", "input"),
        ("runtime", "configuration", "runtime"),
        ("exporter", "timeout", "exporter"),
    ],
)
def test_error_taxonomy(stage, code, want):
    assert error_group(stage, code) == want


def test_metrics_report_sample_window_and_expire_old_flows():
    observer = Observability(None)
    observer.metrics.add(10, False, now=100)
    observer.metrics.add(30, True, now=101)
    s = observer.metrics.snapshot(now=102)
    assert s["sampleCount"] == 2 and s["p50Ms"] == 10 and s["p95Ms"] == 30
    assert s["errorRate"] == 0.5 and s["windowSeconds"] == 300
    assert observer.metrics.snapshot(now=403)["sampleCount"] == 0
    assert observer.metrics.snapshot(now=403)["errorRate"] is None


async def test_retry_spans_represent_real_budget_and_unknown_usage():
    payloads = []
    observer = Observability(
        TelemetryConfig("http://127.0.0.1:13090", "p", "s"),
        transport=httpx.MockTransport(
            lambda r: payloads.append(json.loads(r.content)) or httpx.Response(200, json={})
        ),
    )
    context = demo_context("clarify")
    context.provider.steps.insert(0, AiError("rate_limit"))
    context.observability = observer
    result = await run_chat(demo_request(), context)
    await observer.aclose()
    spans = payloads[0]["resourceSpans"][0]["scopeSpans"][0]["spans"]
    assert len([s for s in spans if s["name"] == "model"]) == 2
    assert result.usage.model_calls == 2 and result.usage.retries == 1
    assert result.usage.input_tokens is None and result.usage.cost_usd is None
    assert "rate_limit" in json.dumps(spans)


async def test_enqueue_during_worker_transport_close_does_not_strand_last_trace():
    closing = asyncio.Event()
    release = asyncio.Event()

    class Transport(httpx.AsyncBaseTransport):
        async def handle_async_request(self, request):
            return httpx.Response(200, json={})

        async def aclose(self):
            closing.set()
            await release.wait()

    observer = Observability(TelemetryConfig("http://127.0.0.1:13090", "p", "s"), transport=Transport())
    observer.start("first").finish()
    await closing.wait()
    observer.start("second").finish()
    release.set()
    await observer.aclose()
    assert observer.counters["exported"] == 2
    assert observer.queue.empty()


async def test_unknown_ai_error_code_cannot_bypass_stage_allowlist():
    payloads = []
    observer = Observability(TelemetryConfig("http://127.0.0.1:13090", "p", "s"),
        transport=httpx.MockTransport(lambda r: (payloads.append(json.loads(r.content)) or httpx.Response(200, json={}))))
    trace = observer.start("generated-server-correlation")
    error = AiError("configuration")
    error.code = "private-user@example.test/provider-key"  # intentionally malformed port error
    with pytest.raises(AiError):
        with trace.stage("product"):
            raise error
    trace.finish(error=error)
    await observer.aclose()
    assert "private-user" not in json.dumps(payloads)
    assert "provider-key" not in json.dumps(payloads)
    assert "configuration" in json.dumps(payloads)
