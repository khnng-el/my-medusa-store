from pathlib import Path
from urllib.parse import unquote
import hashlib
import json
import re

root = Path(__file__).resolve().parents[4]
out = Path(__file__).resolve().parent
report = out / "docs-qa.json"
report.write_text(json.dumps({"status": "running"}) + "\n")
files = sorted((root / "docs").rglob("*.md")) + [root / n for n in ("ROADMAP.md", "ai-evals/README.md", "apps/ai-service/README.md", "apps/ai-service/AGENTS.md")]
broken, whitespace, links = [], [], 0
for file in files:
    fenced = False
    for number, line in enumerate(file.read_text().splitlines(), 1):
        if line.rstrip() != line:
            whitespace.append([str(file.relative_to(root)), number])
        if line.lstrip().startswith("```"):
            fenced = not fenced
            continue
        if fenced:
            continue
        for target in re.findall(r"\[[^\]]+\]\(([^)]+)\)", line):
            target = unquote(target.strip().strip("<>").split("#")[0])
            if not target or re.match(r"^[a-zA-Z][a-zA-Z0-9+.-]*:", target):
                continue
            links += 1
            path = Path(target) if target.startswith("/") else file.parent / target
            if not path.exists():
                broken.append([str(file.relative_to(root)), number, target])
source = json.loads((out / "source-audit.json").read_text())
resource = json.loads((out / "db-resource-audit.json").read_text())
trace = json.loads((out / "trace-audit.json").read_text())
ledger = json.loads((out / "check-results.json").read_text())
required = ["public-http-final", "memory-http-green", "regression-PY04T2", "regression-PY04T3-runtime", "regression-S1-DB", "regression-S1-runtime", "regression-PY02", "regression-PY03S1", "ts-units-release", "python-units-final", "ts-types-release", "medusa-lint-release", "ruff-final", "mypy-final", "storage-source", "storage-wheel", "native-source", "native-wheel", "package-release", "source-package-audit", "db-resource-audit-final", "trace-audit"]
latest = {r["label"]: r["exitCode"] for r in ledger}
assert all(latest.get(n) == 0 for n in required), [(n, latest.get(n)) for n in required if latest.get(n) != 0]
counts = {"public-http-final": 23, "memory-http-green": 19, "regression-PY04T2": 22, "regression-PY04T3-runtime": 13, "regression-S1-DB": 15, "regression-S1-runtime": 10, "regression-PY02": 10, "regression-PY03S1": 8, "ts-units-release": 451}
for label, count in counts.items():
    assert re.search(r"Tests:\s+" + str(count) + r" passed, " + str(count) + r" total", (out / (label + ".log")).read_text()), label
assert "36 passed, 36 total" in (out / "ts-units-release.log").read_text()
assert "396 passed" in (out / "python-units-final.log").read_text()
assert "46 source files" in (out / "mypy-final.log").read_text()
assert "No lint issues found" in (out / "medusa-lint-release.log").read_text()
assert "6 failed, 1 passed, 7 total" in (out / "security-unit-red.log").read_text()
for label, count in [("storage-source", 21), ("storage-wheel", 21), ("native-source", 5), ("native-wheel", 5)]:
    assert len(re.findall(r"^PASS ", (out / (label + ".log")).read_text(), re.M)) == count, label
assert source["baselineFiles"] == 281 and len(source["changedBaseline"]) == 9 and len(source["filesOutsideCapturedBaseline"]) == 2
assert source["packagedSourcesMatched"] == 49 and not source["missing"] and source["onlyAuthorizedBaselineChanges"]
for key in ["rootBackendPythonDependenciesAndLockfilesUnchanged", "existingMedusaModelsMigrationsAndSql001002Unchanged", "pytestNetworkGuardUnchanged", "pythonRuntimeAndScriptsUnchanged", "cachesEnvAndSymlinksExcluded", "serviceRuntimeMatchesRelease"]:
    assert source[key], key
for name, digest in source["releaseSourceHashes"].items():
    file = root / name
    assert hashlib.sha256(file.read_bytes()).hexdigest() == digest, name
    for number, line in enumerate(file.read_text().splitlines(), 1):
        if line.rstrip() != line:
            whitespace.append([name, number])
assert not resource["residualOwnedDatabases"] and not resource["aliveTestProcesses"] and not resource["readOnlySameDayTestNamespace"]
assert len(resource["catalogCounts"]) == 7 and not any(resource["catalogCounts"].values())
assert len(resource["ownedMedusaDatabases"]) + len(resource["ownedCheckpointDatabases"]) == 18
assert len(resource["ownedTemplateDatabases"]) == 12 and len(resource["ownedPidsAudited"]) == 39
assert len(resource["regressionChildPidNotReported"]) == 2
assert all(all(r["flags"].values()) for r in resource["reportedCleanupFlags"])
assert trace["noRawUserSourceAuthMemoryPayload"] and trace["records"] == 167
for name in ["apps/backend/.env.template", "apps/ai-service/.env.template"]:
    content = (root / name).read_text()
    assert "AI_PYTHON_CHECKPOINT_MODE=off" in content and "AI_PYTHON_MEMORY_MODE=off" in content
native = json.loads((out / "native/checkpoint-service-results.json").read_text())
resumes = [r for r in native["cases"] if r["case"] == "public-SIGKILL-native-original-budget-receipt-deadline"]
assert len(resumes) == 1
assert resumes[0]["before"].split(",")[:4] == resumes[0]["after"].split(",")[:4]
assert resumes[0]["usage"]["modelCalls"] == 4 and resumes[0]["usage"]["toolCalls"] == 1 and resumes[0]["usage"]["retries"] == 0
active = ["docs/README.md", "ROADMAP.md", "docs/implementation/progress.md", "docs/implementation/complete-pipeline.md", "docs/implementation/python-ai-runbook.md", "docs/implementation/python-checkpoint-runbook.md", "docs/implementation/python-memory-runbook.md", "docs/implementation/python-provider-policy-runbook.md", "docs/implementation/architecture.md"]
for name in active:
    top = "\n".join((root / name).read_text().splitlines()[:14])
    assert "PL07-S1" in top and "PL08" in top and "off" in top, name
session = (root / "docs/implementation/sessions/2026-10-12-19-pl07-s1.md").read_text()
assert "Prompt đợt tiếp — P04-T3/PL08-S1" in session and "không chạy xuyên" in session
master = (root / "docs/superpowers/plans/2026-10-06-complete-pipeline.md").read_text()
assert "- [ ] Full native+vector+memory application gate" in master
assert "- [ ] Full PL02 acceptance" in master and "- [ ] Full PL06/P04-T2 DoD:" in master
assert "- [ ] Full PL07/QA05 acceptance:" in master
assert "no independent reviewer or subagent" in (out / "implementation-review.md").read_text()
result = {"status": "verified", "markdownFiles": len(files), "localLinks": links, "brokenLinks": broken, "trailingWhitespace": whitespace, "codeFilesWhitespaceChecked": len(source["releaseSourceHashes"]), "successfulCommandsReviewed": required, "countsMatchRawLogs": True, "sourceHashManifestMatchesCurrentFiles": True, "defaultMemoryAndCheckpointOff": True, "sourcePackageResourceTraceConsistent": True, "currentStatusPagesReviewed": active, "review": "scoped self-review; no independent reviewer", "liveUIProductionGatesRemainSeparate": True, "nextBatch": "P04-T3/PL08-S1 UI/browser E2E"}
report.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n")
print(json.dumps(result, ensure_ascii=False, indent=2))
assert not broken and not whitespace
