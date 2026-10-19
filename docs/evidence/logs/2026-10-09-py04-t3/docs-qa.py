from pathlib import Path
import json
import re
from urllib.parse import unquote


root = Path(__file__).resolve().parents[4]
out = root / "docs/evidence/logs/2026-10-09-py04-t3"
files = sorted((root / "docs").rglob("*.md")) + [root / name for name in (
    "ROADMAP.md", "ai-evals/README.md", "apps/ai-service/README.md", "apps/ai-service/AGENTS.md",
)]
broken = []
whitespace = []
links = 0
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

code = []
for folder, suffix in (
    ("apps/ai-service/src", ".py"), ("apps/ai-service/tests", ".py"),
    ("apps/ai-service/scripts", ".py"), ("apps/backend/src/lib/ai", ".ts"),
    ("apps/backend/integration-tests/ai-pipeline", ".ts"),
    ("apps/backend/src/api/internal/ai", ".ts"), ("apps/backend/src/api/store/ai", ".ts"),
    ("apps/backend/src/modules/ai-conversation", ".ts"),
):
    code.extend((root / folder).rglob("*" + suffix))
code.extend((root / "apps/backend/src/workflows").glob("ai-*.ts"))
code.extend((root / "apps/backend/src/jobs").glob("ai-*.ts"))
code.extend((root / "apps/backend/integration-tests").glob("ai-*.cjs"))
code.extend((root / "apps/backend/integration-tests").glob("ai-*.ts"))
code = sorted(set(code))
for file in code:
    for number, line in enumerate(file.read_text().splitlines(), 1):
        if line.rstrip() != line:
            whitespace.append([str(file.relative_to(root)), number])

ledger = json.loads((out / "check-results.json").read_text())
required = [
    "python-units-final", "ts-unit-release", "ruff-final", "t33-mypy-green",
    "ts-types-final-release", "medusa-lint-final-release", "memory-db-api-final-corrected",
    "t33-service-green", "regression-PY02", "regression-PY03S1", "regression-PY04T2",
    "storage-source", "storage-wheel", "native-source", "native-wheel", "package-final",
    "source-package-audit-final", "source-audit-after-docs", "db-resource-audit", "dotenv-isolation-green",
    "t32-migration-generation-green",
]
latest = {item["label"]: item["exitCode"] for item in ledger}
assert all(latest.get(label) == 0 for label in required), "Missing successful final command"
assert "365 passed" in (out / "python-units-final.log").read_text()
counts = {
    "ts-unit-release.log": 418, "memory-db-api-final-corrected.log": 18,
    "t33-service-green.log": 13, "regression-PY02.log": 10,
    "regression-PY03S1.log": 8, "regression-PY04T2.log": 20,
    "dotenv-isolation-green.log": 30,
}
for name, count in counts.items():
    assert re.search(r"Tests:\s+" + str(count) + r" passed, " + str(count) + r" total", (out / name).read_text()), name
assert "33 passed, 33 total" in (out / "ts-unit-release.log").read_text()
assert "46 source files" in (out / "t33-mypy-green.log").read_text()
for name, count in (("storage-source.log", 21), ("storage-wheel.log", 21),
                    ("native-source.log", 5), ("native-wheel.log", 5)):
    assert len(re.findall(r"^PASS ", (out / name).read_text(), re.M)) == count, name

source = json.loads((out / "source-audit.json").read_text())
resource = json.loads((out / "db-resource-audit.json").read_text())
assert source["baselineFiles"] == 227 and len(source["changedBaseline"]) == 27
assert source["packagedSourcesMatched"] == 49 and source["serviceRuntimeMatchesRelease"]
assert source["onlyAuthorizedBaselineChanges"] and not source["missing"]
assert source["rootBackendPythonDependenciesAndLockfilesUnchanged"]
assert source["existingMedusaModelsMigrationsAndSql001002Unchanged"]
assert source["pytestNetworkGuardUnchanged"] and source["cachesEnvAndSymlinksExcluded"]
assert "filesOutsideCapturedBaseline" in source
for mode in ("off", "medusa"):
    assert source["fingerprints"][mode]["source"] == source["fingerprints"][mode]["wheel"]
assert not resource["residualOwnedDatabases"] and not resource["aliveTestProcesses"]
assert not resource["readOnlySameDayTestNamespace"] and not any(resource["catalogCounts"].values())
assert len(resource["catalogCounts"]) == 7
assert len(resource["ownedCheckpointDatabases"]) == 8 and len(resource["ownedMedusaDatabases"]) == 18
assert len(resource["ownedTemplateDatabases"]) == 18 and len(resource["ownedPidsAudited"]) == 44
assert resource["auditMode"] == "read-only-no-drops-no-process-signals"
assert resource["dockerResourcesCreated"] == 0 and resource["persistentServicesStarted"] == 0
assert all(all(item["flags"].values()) for item in resource["reportedCleanupFlags"])
api = json.loads((out / "memory-db-medusa_ai_test_p04_20261009135233_807b52e1.json").read_text())
assert len(api["cases"]) == 18
assert api["cases"][-1]["observedWaitEvent"] == "Lock"
runtime = json.loads((out / "memory-runtime-service-medusa_ai_checkpoint_test_20261009134157_328c51eb.json").read_text())
assert runtime["runtimeVersion"] == source["fingerprints"]["medusa"]["source"]
assert runtime["checkpointCleaned"] and runtime["processStopped"]
migration = json.loads((out / "migration-generation-medusa_ai_test_p04_20261009132536_b5674714.json").read_text())
assert migration["exitCode"] == 0 and migration["newMigrations"] == ["Migration20261009132538.ts"]
assert migration["remainingTestDatabases"] == "0" and migration["temporaryProjectRemoved"]

active = [
    "docs/README.md", "ROADMAP.md", "docs/implementation/progress.md",
    "docs/implementation/python-ai-runbook.md", "docs/implementation/python-checkpoint-runbook.md",
    "docs/implementation/python-provider-policy-runbook.md", "docs/implementation/architecture.md",
    "docs/implementation/complete-pipeline.md", "apps/ai-service/README.md",
]
for name in active:
    top = "\n".join((root / name).read_text().splitlines()[:12])
    assert "PY04-T3" in top and "PL06-S1" in top and "off" in top, name
    assert "graph hiện stateless" not in top and "T3 preference opt-in pending" not in top, name
for name in ("apps/backend/.env.template", "apps/ai-service/.env.template"):
    template = (root / name).read_text()
    assert "AI_PYTHON_CHECKPOINT_MODE=off" in template and "AI_PYTHON_MEMORY_MODE=off" in template
progress = (root / "docs/implementation/progress.md").read_text()
assert re.search(r"\| PY04-T3 \|[^\n]+\| verified scoped engineering;", progress)
assert "PY04-T3 / đợt16" in progress
assert re.search(r"\| PL-06 \|[^\n]+\| planned; PL06-S1", progress)
session = (root / "docs/implementation/sessions/2026-10-09-16-py04-t3.md").read_text()
assert "Prompt đợt tiếp — PL06-S1" in session and "chưa triển khai PL06-S1" in session
assert "SDK đã attempt dotenv" in session and "full native+vector+memory" in session
plan = (root / "docs/superpowers/plans/2026-10-09-py04-t3-memory.md").read_text()
assert "- [ ]" not in plan
master = (root / "docs/superpowers/plans/2026-10-06-complete-pipeline.md").read_text()
assert "src/modules/ai-preference/" not in master
assert "preferences chỉ vào transient Advisor hint" in master
assert "- [ ] Full native+vector+memory application gate" in master
assert "- [ ] Full PL02 acceptance" in master
review = (out / "implementation-review.md").read_text()
assert "no independent reviewer or subagent" in review

result = {
    "markdownFiles": len(files), "localLinks": links, "brokenLinks": broken,
    "codeFilesWhitespaceChecked": len(code), "trailingWhitespace": whitespace,
    "finalSuccessfulCommandsReviewed": required, "countsMatchRawLogs": True,
    "defaultMemoryAndCheckpointOff": True, "t3ScopedEngineeringVerified": True,
    "nextBatchPL06S1Planned": True, "currentStatusPagesReviewed": active,
    "sourcePackageResourceReportsConsistent": True,
    "dotenvFirstAttemptRecordedAndExcludedFromIsolatedAcceptance": True,
    "possibleTemplateNamesAreNotCreationCount": True,
    "fullCombinationLiveUIAndOperationalGatesRemainSeparate": True,
    "review": "local scoped self-review; no independent reviewer",
}
(out / "docs-qa.json").write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n")
print(json.dumps(result, ensure_ascii=False, indent=2))
assert not broken and not whitespace
