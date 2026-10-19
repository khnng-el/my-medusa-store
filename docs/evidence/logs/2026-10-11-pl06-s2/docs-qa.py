from pathlib import Path
from urllib.parse import unquote
import hashlib
import json
import re

root = Path(__file__).resolve().parents[4]
out = root / "docs/evidence/logs/2026-10-11-pl06-s2"
files = sorted((root/"docs").rglob("*.md")) + [root/name for name in (
    "ROADMAP.md", "ai-evals/README.md", "apps/ai-service/README.md", "apps/ai-service/AGENTS.md")]
broken, whitespace, links = [], [], 0
for file in files:
    fenced = False
    for number, line in enumerate(file.read_text().splitlines(), 1):
        if line.rstrip() != line: whitespace.append([str(file.relative_to(root)), number])
        if line.lstrip().startswith("```"): fenced = not fenced; continue
        if fenced: continue
        for target in re.findall(r"\[[^\]]+\]\(([^)]+)\)", line):
            target = unquote(target.strip().strip("<>").split("#")[0])
            if not target or re.match(r"^[a-zA-Z][a-zA-Z0-9+.-]*:", target): continue
            links += 1
            path = Path(target) if target.startswith("/") else file.parent/target
            if not path.exists(): broken.append([str(file.relative_to(root)), number, target])
source = json.loads((out/"source-audit.json").read_text())
resource = json.loads((out/"db-resource-audit.json").read_text())
ledger = json.loads((out/"check-results.json").read_text())
required = ["public-http-final", "regression-PY04T2", "regression-PY04T3-runtime", "regression-PY04T3-api",
    "regression-S1-DB", "regression-S1-runtime", "regression-PY02", "regression-PY03S1",
    "ts-units-release", "python-units-final", "ts-types-release", "medusa-lint-release", "ruff-final", "mypy-final",
    "storage-source", "storage-wheel", "native-source", "native-wheel", "package-release", "source-package-audit-final", "db-resource-audit-final"]
latest = {item["label"]:item["exitCode"] for item in ledger}
assert all(latest.get(label) == 0 for label in required), [(x,latest.get(x)) for x in required if latest.get(x)!=0]
counts = {"ts-units-release":444, "public-http-final":19, "regression-PY04T2":22, "regression-PY04T3-runtime":13,
    "regression-PY04T3-api":18, "regression-S1-DB":15, "regression-S1-runtime":10, "regression-PY02":10, "regression-PY03S1":8}
for label, count in counts.items():
    assert re.search(r"Tests:\s+"+str(count)+r" passed, "+str(count)+r" total", (out/(label+".log")).read_text()), label
assert "35 passed, 35 total" in (out/"ts-units-release.log").read_text()
assert "365 passed" in (out/"python-units-final.log").read_text()
assert "46 source files" in (out/"mypy-final.log").read_text()
assert "No lint issues found" in (out/"medusa-lint-release.log").read_text()
for label, count in [("storage-source",21),("storage-wheel",21),("native-source",5),("native-wheel",5)]:
    assert len(re.findall(r"^PASS ", (out/(label+".log")).read_text(), re.M)) == count, label
assert source["baselineFiles"] == 274 and len(source["changedBaseline"]) == 6 and len(source["filesOutsideCapturedBaseline"]) == 7
assert source["packagedSourcesMatched"] == 49 and not source["missing"] and source["onlyAuthorizedBaselineChanges"]
for key in ["rootBackendPythonDependenciesAndLockfilesUnchanged", "existingMedusaModelsMigrationsAndSql001002Unchanged",
    "pytestNetworkGuardUnchanged", "allPythonSourceTestsScriptsUnchanged", "cachesEnvAndSymlinksExcluded", "serviceRuntimeMatchesRelease"]:
    assert source[key], key
for name, digest in source["releaseSourceHashes"].items():
    file = root/name
    assert hashlib.sha256(file.read_bytes()).hexdigest() == digest, name
    for number, line in enumerate(file.read_text().splitlines(), 1):
        if line.rstrip() != line: whitespace.append([name, number])
assert not resource["residualOwnedDatabases"] and not resource["aliveTestProcesses"] and not resource["readOnlySameDayTestNamespace"]
assert len(resource["catalogCounts"]) == 7 and not any(resource["catalogCounts"].values())
assert len(resource["ownedMedusaDatabases"])+len(resource["ownedCheckpointDatabases"]) == 18
assert len(resource["ownedTemplateDatabases"]) == 12 and len(resource["ownedPidsAudited"]) == 39
assert all(all(item["flags"].values()) for item in resource["reportedCleanupFlags"])
assert len(resource["regressionChildPidNotReported"]) == 2
for name in ["apps/backend/.env.template", "apps/ai-service/.env.template"]:
    text = (root/name).read_text()
    assert "AI_PYTHON_CHECKPOINT_MODE=off" in text and "AI_PYTHON_MEMORY_MODE=off" in text
native = json.loads((out/"regression-PY04T2/checkpoint-service-results.json").read_text())
resume = [c for c in native["cases"] if c["case"] == "public-SIGKILL-native-original-budget-receipt-deadline"]
assert len(resume) == 1
assert resume[0]["before"].split(",")[:4] == resume[0]["after"].split(",")[:4]
assert resume[0]["usage"]["modelCalls"] == 4 and resume[0]["usage"]["toolCalls"] == 1 and resume[0]["usage"]["retries"] == 0
memory_files = list(out.glob("regression-PY04T3-runtime/memory-runtime-service-*.json"))
assert any(any(c["case"] == "public-stateless-mid-turn-withdrawal-before-next-tool" for c in json.loads(p.read_text())["cases"]) for p in memory_files)
active = ["docs/README.md", "ROADMAP.md", "docs/implementation/progress.md", "docs/implementation/complete-pipeline.md",
    "docs/implementation/python-ai-runbook.md", "docs/implementation/python-checkpoint-runbook.md",
    "docs/implementation/python-memory-runbook.md", "docs/implementation/python-provider-policy-runbook.md", "docs/implementation/architecture.md"]
for name in active:
    top = "\n".join((root/name).read_text().splitlines()[:12])
    assert "PL06-S2" in top and "PL07-S1" in top and "off" in top, name
progress = (root/"docs/implementation/progress.md").read_text()
assert "PL06-S1/S2 verified scoped engineering" in progress and "Checkpoint PL06-S2 — đợt18" in progress
session = (root/"docs/implementation/sessions/2026-10-11-18-pl06-s2.md").read_text()
assert "Prompt đợt tiếp — PL07-S1/P04-T2-S2" in session and "không chạy xuyên phases" in session
assert "no independent reviewer or subagent" in (out/"implementation-review.md").read_text()
master = (root/"docs/superpowers/plans/2026-10-06-complete-pipeline.md").read_text()
assert "- [ ] Full native+vector+memory application gate" in master and "- [ ] Full PL02 acceptance" in master
assert "- [x] S2/P04-T2-S1 scoped:" in master and "- [ ] Full PL06/P04-T2 DoD:" in master
result = {"markdownFiles":len(files), "localLinks":links, "brokenLinks":broken, "trailingWhitespace":whitespace,
    "codeFilesWhitespaceChecked":len(source["releaseSourceHashes"]), "finalSuccessfulCommandsReviewed":required,
    "countsMatchRawLogs":True, "sourceHashManifestMatchesCurrentFiles":True, "defaultMemoryAndCheckpointOff":True,
    "currentStatusPagesReviewed":active, "scopedPublicApiVerified":True, "publicNativeOriginalBudgetResumeVerified":True,
    "publicConsentWithdrawalVerified":True, "sourcePackageResourceReportsConsistent":True,
    "reportingGapsAndPossibleTemplateNamesDisclosed":True, "fullCombinationLiveUIAndOperationalGatesRemainSeparate":True,
    "nextBatch": "PL07-S1/P04-T2-S2 before UI", "review":"local scoped self-review; no independent reviewer"}
(out/"docs-qa.json").write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n")
print(json.dumps(result,ensure_ascii=False,indent=2))
assert not broken and not whitespace
