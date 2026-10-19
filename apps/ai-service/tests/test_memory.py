import copy
import importlib.util
import json

import pytest
from pydantic import ValidationError
from test_graph import make_runtime, request_data

from medusa_ai.errors import AiError

NOW = 1791531000000


def helper():
    assert importlib.util.find_spec("medusa_ai.memory") is not None, "Shopping memory module missing"
    import medusa_ai.memory as module
    return module


def snapshot_data(now=NOW):
    return {"subject": "aipref_" + "a" * 64, "revision": 1, "enabled": True,
        "expiresAt": now + 86400000,
        "preferences": {"sizes": ["L"], "colors": ["blue"], "categories": ["shirt"],
                        "budget": {"amount": "300000", "currency": "VND"}},
        "provenance": {"source": "customer-settings", "sourceTurn": None,
            "eventId": "11111111-1111-4111-8111-111111111111", "consentVersion": "shopping-consent-v1",
            "consentedAt": now, "recordedAt": now}}


@pytest.mark.parametrize("patch", [{"email": "test@example.test"}, {"colors": ["blue", "blue"]},
    {"sizes": ["secret"]}, {"categories": ["medical"]}, {"budget": {"amount": "0", "currency": "VND"}},
    {"budget": {"amount": 300000, "currency": "VND"}}])
def test_closed_preferences_reject_unsafe_data(patch):
    with pytest.raises(ValidationError):
        helper().PreferenceValues.model_validate(patch)


def test_snapshot_expiry_closed_schema_and_guest_boundary():
    h = helper()
    envelope = h.MemoryEnvelope.model_validate({"version": "shopping-memory-v1", "snapshot": snapshot_data()})
    envelope.assert_current(NOW)
    with pytest.raises(AiError, match="auth"):
        envelope.assert_current(NOW + 86400000)
    for patch in [{"enabled": False}, {"preferences": None}, {"expiresAt": NOW + 31 * 86400000},
                  {"customerId": "forged"}]:
        with pytest.raises(ValidationError):
            h.MemoryEnvelope.model_validate({"version": "shopping-memory-v1", "snapshot": {**snapshot_data(), **patch}})
    assert h.MemoryEnvelope.model_validate({"version": "shopping-memory-v1", "snapshot": None}).hint() is None
    assert h.memory_mode({}) == "off"
    with pytest.raises(AiError, match="configuration"):
        h.memory_mode({"AI_PYTHON_MEMORY_MODE": "anything"})


async def test_advisor_only_hint_preserves_current_conditions_and_excludes_identity():
    import time

    from medusa_ai.graph import run_chat

    h = helper()
    memory = h.MemoryEnvelope.model_validate({"version": "shopping-memory-v1", "snapshot": snapshot_data(int(time.time() * 1000))})
    runtime = make_runtime(memory=memory)
    captured = []
    complete = runtime.provider.complete

    async def record(request):
        captured.append(request)
        return await complete(request)

    runtime.provider.complete = record
    original = request_data()
    untouched = copy.deepcopy(original)
    result = await run_chat(original, runtime)
    assert original == untouched
    assert result.next_state.conditions.attributes == {"size": ["M"]}
    assert result.usage.model_calls == 4 and result.usage.tool_calls == 2
    for request in captured:
        payload = json.dumps(request.messages, ensure_ascii=False)
        if request.role == "advisor":
            assert "shoppingPreferences" in payload and "blue" in payload
            assert "current input" in payload
        else:
            assert "shoppingPreferences" not in payload and "300000" not in payload
        assert memory.snapshot.subject not in payload and "sourceTurn" not in payload
    persisted = json.dumps(result.wire(), ensure_ascii=False)
    assert "shoppingPreferences" not in persisted and "sourceTurn" not in persisted
    assert "blue" not in json.dumps(runtime.trace)
