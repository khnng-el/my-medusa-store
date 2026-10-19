"""Check captured OTLP against a strict schema, not substring redaction alone."""
import json
import math
from pathlib import Path
import re
import sys

AUDIT_OUTPUT = Path(__file__).resolve().parent
OUT = AUDIT_OUTPUT.parent
ROOT = OUT.parents[3]
sys.path.insert(0, str(ROOT / "apps/ai-service/src"))
from medusa_ai.observability import ENUMS, NUMBERS, PROMPT_LABELS, ROLES, STAGES

enums = {**ENUMS, "stage": STAGES | {"dispatch", "commit", "replay", "reservation", "turn"},
         "role": ROLES, "configurationId": {"B1"},
         "runtimeVersion": {"python-multi-agent-v1-pl09", "medusa-2.19-pl09"},
         "promptVersion": set(PROMPT_LABELS.values()), "costState": {"unknown"},
         "usageState": {"known", "unknown"},
         "errorGroup": {"input", "auth", "data", "tool", "model", "runtime", "exporter"}}
span_keys = {"traceId", "spanId", "parentSpanId", "name", "kind", "startTimeUnixNano",
             "endTimeUnixNano", "attributes", "status", "links"}
names = {"python.turn", "request", "model", "tool", "validation", "handoff", "runtime",
         "exporter", "validation.finalize"} | {"agent." + r for r in ROLES} | {
         "medusa." + s for s in ["turn", "dispatch", "validation", "commit", "replay", "request", "reservation"]}
def hex_id(value, length):
    assert isinstance(value, str) and re.fullmatch("[0-9a-f]{%d}" % length, value)

counts = {}
for path in sorted(OUT.rglob("*-otel-spans.jsonl")):
    count = 0
    for line in path.read_text().splitlines():
        batch = json.loads(line)
        if "spans" in batch:
            assert set(batch) == {"spans"}
            spans = batch["spans"]
        else:
            assert set(batch) == {"resourceSpans"} and len(batch["resourceSpans"]) == 1
            resource = batch["resourceSpans"][0]
            assert set(resource) == {"resource", "scopeSpans"}
            assert resource["resource"] == {"attributes": [
                {"key": "service.name", "value": {"stringValue": "medusa-ai-backend"}},
                {"key": "service.version", "value": {"stringValue": "2.19-pl09"}}]}
            assert len(resource["scopeSpans"]) == 1
            scope = resource["scopeSpans"][0]
            assert set(scope) == {"scope", "spans"}
            assert scope["scope"] == {"name": "medusa.ai.metadata", "version": "1"}
            spans = scope["spans"]
        for span in spans:
            assert set(span) <= span_keys and span["name"] in names and span["kind"] == 1
            hex_id(span["traceId"], 32)
            hex_id(span["spanId"], 16)
            if "parentSpanId" in span:
                hex_id(span["parentSpanId"], 16)
            for link in span.get("links", []):
                assert set(link) == {"traceId", "spanId"}
                hex_id(link["traceId"], 32)
                hex_id(link["spanId"], 16)
            assert len(span.get("links", [])) <= 1
            assert int(span["endTimeUnixNano"]) >= int(span["startTimeUnixNano"]) > 0
            assert set(span["status"]) == {"code"} and span["status"]["code"] in {1, 2}
            for attribute in span["attributes"]:
                assert set(attribute) == {"key", "value"} and len(attribute["value"]) == 1
                key, wrapped = attribute["key"], attribute["value"]
                value = next(iter(wrapped.values()))
                if key == "langfuse.observation.type":
                    assert wrapped == {"stringValue": "span"}
                    continue
                assert key.startswith("langfuse.observation.metadata.")
                key = key.removeprefix("langfuse.observation.metadata.")
                if key in NUMBERS:
                    assert set(wrapped) == {"doubleValue"} and type(value) in {int, float}
                    assert math.isfinite(value) and 0 <= value <= 1e9
                elif key in {"replayOfTraceId", "replayOfSpanId"}:
                    assert set(wrapped) == {"stringValue"} and span["name"] == "medusa.turn"
                    hex_id(value, 32 if key == "replayOfTraceId" else 16)
                    link_key = "traceId" if key == "replayOfTraceId" else "spanId"
                    assert len(span.get("links", [])) == 1 and value == span["links"][0][link_key]
                elif key == "replayed":
                    assert set(wrapped) == {"boolValue"} and type(value) is bool
                else:
                    assert key in enums and set(wrapped) == {"stringValue"} and value in enums[key]
            count += 1
    counts[str(path.relative_to(OUT))] = count
assert counts
provider_files = list(OUT.rglob("provider-http-traces.jsonl"))
provider_lines = 0
for path in provider_files:
    for line in path.read_text().splitlines():
        row = json.loads(line)
        assert set(row) == {"agent", "transport"}
        assert row["agent"] in ROLES and row["transport"] == "loopback-provider-HTTP-double"
        provider_lines += 1
proof = {"method": "strict-OTLP-keys-fixed-enums-numeric-types-and-generated-hex-identifiers",
         "capturedPayloadFiles": counts, "capturedSpans": sum(counts.values()),
         "providerMetadataFiles": len(provider_files), "providerMetadataRows": provider_lines,
         "arbitraryTextIdentityCredentialAndRawExceptionsExcludedBySchema": True,
         "scope": "captured-OTLP-and-provider-metadata-not-universal-artifact-or-dashboard-proof",
         "redFailureFixture": "python-error-allowlist-red.log contains intentional synthetic marker, not a real credential",
         "dashboardProof": False}
(AUDIT_OUTPUT / "privacy-audit.json").write_text(json.dumps(proof, indent=2) + "\n")
print(json.dumps(proof, indent=2))
