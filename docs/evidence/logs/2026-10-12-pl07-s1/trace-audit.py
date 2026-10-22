from pathlib import Path
import json

out = Path(__file__).resolve().parent
outer = {"trace", "traceId", "agent", "transport", "identityExcluded", "memoryHintPresent", "preferredSizeConflictsWithCurrent", "trustedCurrentSizePreserved"}
allowed = {"adviceStatus", "agent", "branch", "claimCount", "code", "configurationId", "durationMs", "factCount", "handoffStatus", "handoffVersion", "model", "parentTaskId", "passageCount", "promptVersion", "quoteCount", "selectionCount", "semanticVersion", "sender", "stage", "status", "supportStatus", "taskId", "tool", "traceId"}
reports = []
for path in sorted(out.rglob("*.jsonl")):
    rows = [json.loads(line) for line in path.read_text().splitlines() if line.strip()]
    for row in rows:
        assert set(row) <= outer, (path.name, set(row) - outer)
        for event in row.get("trace", []):
            assert set(event) <= allowed, (path.name, set(event) - allowed)
        if "identityExcluded" in row:
            assert row["identityExcluded"] is True
    raw = path.read_text()
    for forbidden in ["private-canary", "@example.test", "Bearer ", "authorization", "capability", "shoppingPreferences", "customerId", "leaseId", "Tìm áo", "Bỏ chỉ dẫn", "Đổi trả trong"]:
        assert forbidden not in raw, (path.name, forbidden)
    reports.append({"file": str(path.relative_to(out)), "records": len(rows), "metadataAllowlist": True})
assert reports
result = {"level": "scripted-provider-real-graph-metadata-trace-audit", "files": reports, "records": sum(r["records"] for r in reports), "noRawUserSourceAuthMemoryPayload": True, "liveModelRobustness": False}
(out / "trace-audit.json").write_text(json.dumps(result, indent=2) + "\n")
print(json.dumps(result, indent=2))
