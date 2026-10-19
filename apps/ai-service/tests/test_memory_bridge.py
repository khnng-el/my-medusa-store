import hashlib
import json
import time

import httpx
import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError
from test_bridge import envelope
from test_graph import make_runtime, request_data
from test_memory import snapshot_data
from test_policy_snapshot import registry_data
from test_production import SERVICE, TOOL, env_data

from medusa_ai.api import create_app
from medusa_ai.bridge_contracts import BridgeRequest
from medusa_ai.checkpoints.authority import canonical
from medusa_ai.checkpoints.fingerprint import runtime_fingerprint
from medusa_ai.errors import AiError
from medusa_ai.medusa_tools import MedusaTools
from medusa_ai.memory import MemoryEnvelope
from medusa_ai.production import create_production_app


def with_memory():
    raw = envelope()
    raw['memory'] = {'version': 'shopping-memory-v1', 'snapshot': snapshot_data(int(time.time() * 1000))}
    return raw


def test_bridge_carries_closed_memory_envelope():
    raw = with_memory()
    assert BridgeRequest.model_validate(raw).memory.wire() == raw['memory']
    with pytest.raises(ValidationError):
        BridgeRequest.model_validate({**raw, 'memory': {**raw['memory'], 'customerId': 'forged'}})


def test_api_rejects_factory_that_drops_or_invents_memory():
    raw = with_memory()
    client = TestClient(create_app(SERVICE, bridge_runtime_factory=lambda _: make_runtime()))
    result = client.post('/internal/v1/medusa-chat', json=raw, headers={'Authorization': f'Bearer {SERVICE}'})
    assert result.status_code == 503 and result.json()['errorCode'] == 'configuration'
    memory = MemoryEnvelope.model_validate(raw['memory'])
    client = TestClient(create_app(SERVICE, bridge_runtime_factory=lambda _: make_runtime(memory=memory)))
    result = client.post('/internal/v1/medusa-chat', json=envelope(), headers={'Authorization': f'Bearer {SERVICE}'})
    assert result.status_code == 503


@pytest.mark.parametrize('mode,attach,expected', [('off', True, 'configuration'), ('medusa', False, 'configuration'), ('medusa', True, 'auth')])
def test_production_memory_mode_and_fresh_denial_prevent_dispatch(tmp_path, mode, attach, expected):
    file = tmp_path / 'policy.json'
    file.write_text(json.dumps(registry_data()))
    calls = []
    def handle(request):
        calls.append(request.url.path)
        return httpx.Response(401, json={'errorCode': 'auth'})
    raw = with_memory() if attach else envelope()
    raw['chat']['sales']['salesChannelId'] = 'sc_test'
    client = TestClient(create_production_app({**env_data(file), 'AI_PYTHON_MEMORY_MODE': mode}, transport=httpx.MockTransport(handle)))
    result = client.post('/internal/v1/medusa-chat', json=raw, headers={'Authorization': f'Bearer {SERVICE}'})
    assert result.json()['errorCode'] == expected
    assert calls == (['/internal/ai/v1/memory-authority'] if expected == 'auth' else [])


async def test_memory_callback_binds_digest_and_does_not_consume_tool_sequence():
    raw = with_memory()
    request = BridgeRequest.model_validate(raw)
    digest = hashlib.sha256(canonical(raw['memory'])).hexdigest()
    calls = []
    def handle(wire):
        data = json.loads(wire.content)
        calls.append(data)
        if wire.url.path.endswith('memory-authority'):
            assert data == {'version': 'shopping-memory-check-v1', 'leaseId': request.authority.lease_id,
                            'traceId': request.chat.trace_id, 'memoryDigest': digest}
            return httpx.Response(200, json={'version': 'shopping-memory-confirmed-v1', 'leaseId': data['leaseId'],
                'traceId': data['traceId'], 'memoryDigest': digest, 'sessionRevision': 0})
        return httpx.Response(200, json={'version': 'ai-tool-v1', 'traceId': request.chat.trace_id, 'sequence': 1, 'items': []})
    tools = MedusaTools('http://127.0.0.1:9000', TOOL, request, transport=httpx.MockTransport(handle))
    try:
        await tools.authorize_memory()
        await tools.authorize_memory()
        await tools.search(request_data()['state']['conditions'] or {'terms': [], 'attributes': {}, 'maxBudget': None, 'productIds': [], 'limit': 20}, request.chat.sales)
        assert calls[-1]['sequence'] == 1
    finally:
        await tools.aclose()


@pytest.mark.parametrize('patch', [{'memoryDigest': 'f' * 64}, {'leaseId': 'other'}, {'traceId': 'other'}, {'customerId': 'forged'}])
async def test_memory_confirmation_cannot_change_scope(patch):
    raw = with_memory()
    request = BridgeRequest.model_validate(raw)
    data = {'version': 'shopping-memory-confirmed-v1', 'leaseId': request.authority.lease_id,
        'traceId': request.chat.trace_id, 'memoryDigest': hashlib.sha256(canonical(raw['memory'])).hexdigest(), 'sessionRevision': 0}
    tools = MedusaTools('http://127.0.0.1:9000', TOOL, request, transport=httpx.MockTransport(lambda _: httpx.Response(200, json={**data, **patch})))
    try:
        with pytest.raises(AiError):
            await tools.authorize_memory()
    finally:
        await tools.aclose()


async def test_stateless_rechecks_consent_before_each_reservation_without_reset():
    memory = MemoryEnvelope.model_validate(with_memory()['memory'])
    calls = []
    async def authorize():
        calls.append('fresh')
        if len(calls) == 2:
            raise AiError('auth')
    runtime = make_runtime(memory=memory, authorize_callback=authorize)
    await runtime.reserve('model')
    with pytest.raises(AiError, match='auth'):
        await runtime.reserve('tool')
    assert runtime.budget.model_calls == 1 and runtime.budget.tool_calls == 0
    assert calls == ['fresh', 'fresh']


def test_runtime_fingerprint_binds_memory_mode():
    assert runtime_fingerprint({}) == runtime_fingerprint({'AI_PYTHON_MEMORY_MODE': 'off'})
    assert runtime_fingerprint({}) != runtime_fingerprint({'AI_PYTHON_MEMORY_MODE': 'medusa'})
