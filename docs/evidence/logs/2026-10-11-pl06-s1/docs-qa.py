from pathlib import Path
import json
import re
from urllib.parse import unquote


root = Path(__file__).resolve().parents[4]
out = root / "docs/evidence/logs/2026-10-11-pl06-s1"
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


import hashlib
ledger = json.loads((out / "check-results.json").read_text())
required = ["s12-migration-green", "s12-db-final", "s13-runtime-final", "ts-units-final", "python-units-final",
 "ruff-final", "mypy-final", "ts-types-release", "medusa-lint-final", "regression-PY02", "regression-PY03S1",
 "regression-PY04T2-ledger", "regression-PY04T3-api-final", "regression-PY04T3-runtime-ledger",
 "storage-source", "storage-wheel", "native-source", "native-wheel", "package-release", "source-package-audit-final", "db-resource-audit"]
latest = {item["label"]:item["exitCode"] for item in ledger}
assert all(latest.get(label) == 0 for label in required), [(x,latest.get(x)) for x in required if latest.get(x)!=0]
assert "365 passed" in (out/"python-units-final.log").read_text()
counts = {"ts-units-final":421,"s12-db-final":15,"s13-runtime-final":10,"regression-PY02":10,
 "regression-PY03S1":8,"regression-PY04T2-ledger":20,"regression-PY04T3-api-final":18,"regression-PY04T3-runtime-ledger":13}
for label,count in counts.items():
 assert re.search(r"Tests:\s+"+str(count)+r" passed, "+str(count)+r" total",(out/(label+".log")).read_text()),label
assert "34 passed, 34 total" in (out/"ts-units-final.log").read_text()
assert "46 source files" in (out/"mypy-final.log").read_text()
assert "No lint issues found" in (out/"medusa-lint-final.log").read_text()
for label,count in [("storage-source",21),("storage-wheel",21),("native-source",5),("native-wheel",5)]:
 assert len(re.findall(r"^PASS ",(out/(label+".log")).read_text(),re.M))==count,label
source=json.loads((out/"source-audit.json").read_text())
resource=json.loads((out/"db-resource-audit.json").read_text())
assert source["baselineFiles"]==262 and len(source["changedBaseline"])==14 and len(source["filesOutsideCapturedBaseline"])==9
assert source["packagedSourcesMatched"]==49 and not source["missing"] and source["onlyAuthorizedBaselineChanges"]
for key in ["rootBackendPythonDependenciesAndLockfilesUnchanged","existingMedusaModelsMigrationsAndSql001002Unchanged",
 "pytestNetworkGuardUnchanged","cachesEnvAndSymlinksExcluded","serviceRuntimeMatchesRelease"]: assert source[key],key
for name,digest in source["releaseSourceHashes"].items():
 assert hashlib.sha256((root/name).read_bytes()).hexdigest()==digest,name
assert not resource["residualOwnedDatabases"] and not resource["aliveTestProcesses"] and not resource["readOnlySameDayTestNamespace"]
assert len(resource["catalogCounts"])==7 and not any(resource["catalogCounts"].values())
assert len(resource["ownedMedusaDatabases"])+len(resource["ownedCheckpointDatabases"])==31
assert len(resource["ownedTemplateDatabases"])==22 and len(resource["ownedPidsAudited"])==51
assert all(all(item["flags"].values()) for item in resource["reportedCleanupFlags"])
assert all(item["removed"] for item in json.loads((out/"owned-config-cleanup.json").read_text()))
active=["docs/README.md","ROADMAP.md","docs/implementation/progress.md","docs/implementation/python-ai-runbook.md",
 "docs/implementation/python-checkpoint-runbook.md","docs/implementation/python-memory-runbook.md",
 "docs/implementation/python-provider-policy-runbook.md","docs/implementation/architecture.md",
 "docs/implementation/complete-pipeline.md","apps/ai-service/README.md"]
for name in active:
 top="\n".join((root/name).read_text().splitlines()[:12])
 assert "PL06-S1" in top and "PL06-S2" in top and "off" in top,name
for name in ["apps/backend/.env.template","apps/ai-service/.env.template"]:
 text=(root/name).read_text(); assert "AI_PYTHON_CHECKPOINT_MODE=off" in text and "AI_PYTHON_MEMORY_MODE=off" in text
progress=(root/"docs/implementation/progress.md").read_text()
assert re.search(r"\| PL-06 \|[^\n]+\| in_progress; PL06-S1 verified scoped engineering;",progress)
assert "PL06-S1 / đợt17" in progress and "public API/security pending" in progress
session=(root/"docs/implementation/sessions/2026-10-11-17-pl06-s1.md").read_text()
assert "Prompt đợt tiếp — PL06-S2/P04-T2-S1" in session and "chưa triển khai S2" in session
assert "không phải full backend SIGKILL" in session and "không chạy xuyên phases" in session
assert "no independent reviewer or subagent" in (out/"implementation-review.md").read_text()
master=(root/"docs/superpowers/plans/2026-10-06-complete-pipeline.md").read_text()
assert "- [ ] Full native+vector+memory application gate" in master and "- [ ] Full PL02 acceptance" in master
assert "- [ ] DoD: atomic storage" in master and "PL06-S1 verified scoped engineering" in master
successful_native_ledger=[]
for pattern in ["regression-PY04T2/checkpoint-service-*.json","regression-PY04T3-runtime/memory-runtime-service-*.json"]:
 for p in out.glob(pattern):
  data=json.loads(p.read_text()); cases=[c for c in data.get("cases",[]) if c.get("medusa")]
  if not cases: continue
  for case in cases:
   medusa=case["medusa"]; assert medusa["chargeCount"]==1
   assert medusa["dispatchCount"] in [1,2] and medusa["fence"]==medusa["dispatchCount"]
   assert medusa["originalDeadlineAt"]-medusa["originalStartedAt"]==20000
  successful_native_ledger.append(str(p.relative_to(out)))
assert len(successful_native_ledger)>=2
migrations=[json.loads(p.read_text()) for p in out.glob("migration-generation-*.json")]
assert any(d.get("exitCode")==0 and d["newMigrations"]==["Migration20261011145309.ts"] and d["remainingTestDatabases"]=="0" and d["temporaryProjectRemoved"] for d in migrations)
result={"markdownFiles":len(files),"localLinks":links,"brokenLinks":broken,"codeFilesWhitespaceChecked":len(code),
 "trailingWhitespace":whitespace,"finalSuccessfulCommandsReviewed":required,"countsMatchRawLogs":True,
 "sourceHashManifestMatchesCurrentFiles":True,"defaultMemoryAndCheckpointOff":True,"s1ScopedEngineeringVerified":True,
 "nextBatchPL06S2PublicAPIPending":True,"currentStatusPagesReviewed":active,
 "sourcePackageResourceReportsConsistent":True,"nativeMedusaLedgerReports":successful_native_ledger,
 "failedBootstrapAndResourceReportingGapsDisclosed":True,"possibleTemplateNamesAreNotCreationCount":True,
 "fullCombinationLiveUIAndOperationalGatesRemainSeparate":True,"review":"local scoped self-review; no independent reviewer"}
(out/"docs-qa.json").write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n")
print(json.dumps(result,ensure_ascii=False,indent=2))
assert not broken and not whitespace
