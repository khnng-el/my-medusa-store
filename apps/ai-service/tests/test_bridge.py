import time

import httpx
import pytest
from fastapi.testclient import TestClient
from test_graph import make_runtime, request_data

from medusa_ai.api import create_app
from medusa_ai.errors import AiError

TOKEN = "ephemeral-unit-token-32-characters-long"
HEADERS = {"Authorization": f"Bearer {TOKEN}"}


def envelope():
    now = int(time.time() * 1000)
    return {
        "version": "python-medusa-v1",
        "chat": request_data(),
        "authority": {"leaseId": "lease_test", "issuedAt": now, "expiresAt": now + 20000},
    }


def app_client():
    return TestClient(
        create_app(service_token=TOKEN, bridge_runtime_factory=lambda _: make_runtime("clarify"))
    )


def test_bridge_endpoint_auth_before_body():
    response = app_client().post("/internal/v1/medusa-chat", content="bad")
    assert response.status_code == 401
    assert response.json() == {"errorCode": "auth"}


def test_bridge_replay_is_denied_and_authority_does_not_escape():
    client, data = app_client(), envelope()
    response = client.post("/internal/v1/medusa-chat", json=data, headers=HEADERS)
    assert response.status_code == 200
    assert "lease_test" not in response.text
    assert client.post("/internal/v1/medusa-chat", json=data, headers=HEADERS).status_code == 401


@pytest.mark.parametrize(
    "extra", [{"owner": "other"}, {"callbackUrl": "http://evil.test"}, {"tools": []}]
)
def test_bridge_denies_arbitrary_authority(extra):
    data = envelope()
    data["authority"].update(extra)
    response = app_client().post("/internal/v1/medusa-chat", json=data, headers=HEADERS)
    assert response.status_code == 422
    assert response.json() == {"errorCode": "invalid_input"}


@pytest.mark.parametrize("delta", [-1, 60000])
def test_expired_or_overlong_authority_denied(delta):
    data = envelope()
    data["authority"]["expiresAt"] = data["authority"]["issuedAt"] + delta
    assert app_client().post(
        "/internal/v1/medusa-chat", json=data, headers=HEADERS
    ).status_code in {401, 422}


@pytest.mark.parametrize(
    "url",
    [
        "http://evil.test",
        "http://localhost:9000/path",
        "https://user:pass@example.com",
        "https://example.com?x=y",
    ],
)
def test_fixed_tool_url_rejects_unsafe_configuration(url):
    from medusa_ai.bridge_contracts import BridgeRequest
    from medusa_ai.medusa_tools import MedusaTools

    with pytest.raises(AiError, match="configuration"):
        MedusaTools(url, TOKEN, BridgeRequest.model_validate(envelope()))


async def test_tools_refuse_changed_sales_before_network():
    from medusa_ai.bridge_contracts import BridgeRequest
    from medusa_ai.contracts import SalesContext
    from medusa_ai.medusa_tools import MedusaTools

    tools = MedusaTools("http://127.0.0.1:9000", TOKEN, BridgeRequest.model_validate(envelope()))
    try:
        with pytest.raises(AiError, match="auth"):
            await tools.get_products(
                ["p1"], SalesContext(region_id="foreign", sales_channel_id="sc1", currency="VND")
            )
    finally:
        await tools.aclose()


@pytest.mark.parametrize(
    "status,body,code",
    [
        (302, {}, "upstream"),
        (401, {"errorCode": "auth"}, "auth"),
        (
            200,
            {"version": "ai-tool-v1", "traceId": "wrong", "sequence": 1, "items": []},
            "invalid_response",
        ),
        (
            200,
            {
                "version": "ai-tool-v1",
                "traceId": "trace_demo",
                "sequence": 1,
                "items": [{"bad": "data"}],
            },
            "invalid_response",
        ),
    ],
)
async def test_tools_validate_response_and_safe_errors(status, body, code):
    from medusa_ai.bridge_contracts import BridgeRequest
    from medusa_ai.medusa_tools import MedusaTools

    data = BridgeRequest.model_validate(envelope())
    tools = MedusaTools(
        "http://127.0.0.1:9000",
        TOKEN,
        data,
        transport=httpx.MockTransport(lambda _: httpx.Response(status, json=body)),
    )
    try:
        with pytest.raises(AiError, match=code):
            await tools.get_products(["p1"], data.chat.sales)
    finally:
        await tools.aclose()


async def test_tools_send_no_capability_sales_or_url_and_parse_empty_result():
    import json

    from medusa_ai.bridge_contracts import BridgeRequest
    from medusa_ai.medusa_tools import MedusaTools

    data = BridgeRequest.model_validate(envelope())
    calls = []

    def responder(request):
        calls.append(json.loads(request.content))
        assert request.url.path == "/internal/ai/v1/tools"
        assert request.headers["Authorization"] == f"Bearer {TOKEN}"
        return httpx.Response(
            200,
            json={
                "version": "ai-tool-v1",
                "traceId": data.chat.trace_id,
                "sequence": len(calls),
                "items": [],
            },
        )

    tools = MedusaTools(
        "http://127.0.0.1:9000", TOKEN, data, transport=httpx.MockTransport(responder)
    )
    try:
        assert await tools.get_products(["p1"], data.chat.sales) == []
        assert set(calls[0]) == {"version", "leaseId", "traceId", "sequence", "tool", "arguments"}
        assert calls[0]["arguments"] == {
            "productIds": ["p1"],
            "trustedQuery": {
                "terms": [],
                "attributes": {},
                "maxBudget": None,
                "productIds": ["p1"],
                "limit": 20,
            },
        }
    finally:
        await tools.aclose()


async def test_id_get_carries_trusted_quantity_separately_from_model_tool_args():
    import json

    from medusa_ai.bridge_contracts import BridgeRequest
    from medusa_ai.contracts import ProductQuery
    from medusa_ai.medusa_tools import MedusaTools

    data = BridgeRequest.model_validate(envelope())

    def responder(request):
        args = json.loads(request.content)["arguments"]
        assert args["trustedQuery"]["quantity"] == 2
        return httpx.Response(
            200,
            json={
                "version": "ai-tool-v1",
                "traceId": data.chat.trace_id,
                "sequence": 1,
                "items": [],
            },
        )

    tools = MedusaTools(
        "http://127.0.0.1:9000", TOKEN, data, transport=httpx.MockTransport(responder)
    )
    try:
        query = ProductQuery(
            terms=[], attributes={}, max_budget=None, product_ids=["p1"], limit=5, quantity=2
        )
        assert await tools.get_products(["p1"], data.chat.sales, query) == []
    finally:
        await tools.aclose()


@pytest.mark.parametrize(
    "failure,code",
    [
        (httpx.ReadTimeout("private-url"), "timeout"),
        (httpx.ConnectError("private-token"), "network"),
    ],
)
async def test_transport_error_is_safe(failure, code):
    from medusa_ai.bridge_contracts import BridgeRequest
    from medusa_ai.medusa_tools import MedusaTools

    data = BridgeRequest.model_validate(envelope())

    def responder(_):
        raise failure

    tools = MedusaTools(
        "http://127.0.0.1:9000", TOKEN, data, transport=httpx.MockTransport(responder)
    )
    try:
        with pytest.raises(AiError, match=code) as caught:
            await tools.get_products(["p1"], data.chat.sales)
        assert "private" not in str(caught.value)
    finally:
        await tools.aclose()


@pytest.mark.parametrize(
    "content",
    [
        b"x" * 131073,
        b"not-json",
        b'{"version":"ai-tool-v1","sequence":1,"traceId":"wrong","items":[]}',
    ],
)
async def test_invalid_transport_body_is_fail_closed(content):
    from medusa_ai.bridge_contracts import BridgeRequest
    from medusa_ai.medusa_tools import MedusaTools

    data = BridgeRequest.model_validate(envelope())
    tools = MedusaTools(
        "http://127.0.0.1:9000",
        TOKEN,
        data,
        transport=httpx.MockTransport(lambda _: httpx.Response(200, content=content)),
    )
    try:
        with pytest.raises(AiError, match="invalid_response"):
            await tools.get_products(["p1"], data.chat.sales)
    finally:
        await tools.aclose()


def test_api_closes_runtime_on_success_and_provider_failure():
    closed = []

    async def close():
        closed.append(True)

    def factory(_):
        ctx = make_runtime("clarify")
        ctx.close_callback = close
        return ctx

    client = TestClient(create_app(service_token=TOKEN, bridge_runtime_factory=factory))
    assert (
        client.post("/internal/v1/medusa-chat", json=envelope(), headers=HEADERS).status_code == 200
    )
    assert closed == [True]

    def failed(_):
        ctx = make_runtime(steps=[AiError("upstream")])
        ctx.close_callback = close
        return ctx

    client = TestClient(create_app(service_token=TOKEN, bridge_runtime_factory=failed))
    assert (
        client.post("/internal/v1/medusa-chat", json=envelope(), headers=HEADERS).status_code == 502
    )
    assert closed == [True, True]


def test_api_closes_runtime_if_authority_expires_during_factory():
    closed = []

    async def close():
        closed.append(True)

    def factory(request):
        ctx = make_runtime("clarify")
        ctx.close_callback = close
        request.authority.expires_at = int(time.time() * 1000) - 1
        return ctx

    client = TestClient(create_app(service_token=TOKEN, bridge_runtime_factory=factory))
    result = client.post("/internal/v1/medusa-chat", json=envelope(), headers=HEADERS)
    assert result.status_code == 401
    assert closed == [True]


def test_close_failure_is_safe_and_cannot_return_success():
    async def close():
        raise RuntimeError("private credential diagnostic")

    def factory(_):
        ctx = make_runtime("clarify")
        ctx.close_callback = close
        return ctx

    client = TestClient(create_app(service_token=TOKEN, bridge_runtime_factory=factory))
    result = client.post("/internal/v1/medusa-chat", json=envelope(), headers=HEADERS)
    assert result.status_code == 502
    assert result.json() == {"errorCode": "upstream"}
