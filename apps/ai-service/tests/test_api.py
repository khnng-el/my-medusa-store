import pytest
from fastapi.testclient import TestClient
from test_graph import make_runtime, request_data

TOKEN = "local-unit-test-service-token-32-chars"
HEADERS = {"Authorization": f"Bearer {TOKEN}"}


def client(runtime_factory=None, service_token=TOKEN):
    from medusa_ai.api import create_app

    return TestClient(create_app(service_token=service_token, runtime_factory=runtime_factory))


def test_unconfigured_runtime_is_not_ready():
    c = client()
    assert c.get("/healthz").status_code == 200
    assert c.get("/readyz").status_code == 503
    assert c.post("/internal/v1/chat", json=request_data(), headers=HEADERS).status_code == 503


@pytest.mark.parametrize(
    "headers",
    [
        {},
        {"Authorization": "Bearer wrong"},
        {"Authorization": f"Basic {TOKEN}"},
        {"Authorization": "Bearer"},
    ],
)
def test_auth_before_body_validation(headers):
    c = client(lambda: make_runtime("clarify"))
    result = c.post("/internal/v1/chat", content="not-json", headers=headers)
    assert result.status_code == 401
    assert result.json() == {"errorCode": "auth"}
    assert TOKEN not in result.text


@pytest.mark.parametrize("token", [None, "", "short", " " * 40, "\x00" * 40, "\x1b" * 40])
def test_missing_service_token_fails_closed(token):
    c = client(lambda: make_runtime("clarify"), service_token=token)
    assert c.get("/readyz").status_code == 503
    assert c.post("/internal/v1/chat", json=request_data(), headers=HEADERS).status_code == 503


def test_success_internal_api_response_compatible_shape():
    c = client(lambda: make_runtime("combined"))
    assert c.get("/readyz").status_code == 200
    result = c.post("/internal/v1/chat", json=request_data(), headers=HEADERS)
    assert result.status_code == 200
    assert set(result.json()) == {
        "reply",
        "productIds",
        "citations",
        "traceId",
        "nextState",
        "usage",
        "steps",
    }
    assert result.json()["usage"]["modelCalls"] == 4
    steps = result.json()["steps"]
    assert [s["kind"] for s in steps if s["kind"] in {"model", "tool"}].count("model") == 4
    assert all(set(s) == {"agent", "kind", "name", "ms", "status"} and isinstance(s["ms"], int) for s in steps)
    assert result.headers.get("access-control-allow-origin") is None


@pytest.mark.parametrize(
    "field,value",
    [
        ("provider", "remote"),
        ("checkpointId", "foreign"),
        ("ownerId", "someone"),
        ("facts", []),
        ("callbackUrl", "https://example.com"),
    ],
)
def test_client_cannot_supply_authority_fields(field, value):
    c = client(lambda: make_runtime("clarify"))
    body = request_data()
    body[field] = value
    result = c.post("/internal/v1/chat", json=body, headers=HEADERS)
    assert result.status_code == 422
    assert result.json() == {"errorCode": "invalid_input"}


def test_validation_error_does_not_echo_message_or_secret():
    body = request_data()
    body["message"] = "private-customer-message-" * 200
    body["apiKey"] = "private-provider-key"
    result = client(lambda: make_runtime("clarify")).post(
        "/internal/v1/chat", json=body, headers=HEADERS
    )
    assert result.status_code == 422
    assert "private" not in result.text and TOKEN not in result.text


@pytest.mark.parametrize(
    "content",
    ["not-json", "[]", '{"version":NaN}', '{"version":"python-chat-v1","version":"other"}'],
)
def test_invalid_json_is_safe(content):
    result = client(lambda: make_runtime("clarify")).post(
        "/internal/v1/chat", content=content, headers=HEADERS
    )
    assert result.status_code == 422
    assert result.json() == {"errorCode": "invalid_input"}


def test_large_body_rejected_before_runtime():
    def unexpected():
        raise AssertionError("must not create runtime")

    result = client(unexpected).post("/internal/v1/chat", content="x" * 131073, headers=HEADERS)
    assert result.status_code == 413
    assert result.json() == {"errorCode": "invalid_input"}


def test_provider_error_is_safe_and_request_does_not_leak():
    from medusa_ai.errors import AiError

    c = client(lambda: make_runtime(steps=[AiError("auth")]))
    result = c.post("/internal/v1/chat", json=request_data(), headers=HEADERS)
    assert result.status_code == 502
    assert result.json() == {"errorCode": "auth"}


def test_runtime_factory_failure_does_not_echo_exception():
    def failure():
        raise ValueError("private-provider-key")

    result = client(failure).post("/internal/v1/chat", json=request_data(), headers=HEADERS)
    assert result.status_code == 503
    assert result.json() == {"errorCode": "configuration"}


def test_service_has_no_public_chat_route_or_browser_cors():
    c = client(lambda: make_runtime("clarify"))
    assert c.post("/chat", json=request_data()).status_code == 404
    assert (
        c.options(
            "/internal/v1/chat",
            headers={"Origin": "https://example.com", "Access-Control-Request-Method": "POST"},
        ).headers.get("access-control-allow-origin")
        is None
    )
