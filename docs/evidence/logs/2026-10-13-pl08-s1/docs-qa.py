from pathlib import Path
from urllib.parse import unquote
import hashlib,json,re
root=Path(__file__).resolve().parents[4];out=Path(__file__).resolve().parent
report=out/"docs-qa.json";report.write_text('{"status":"running"}\n')
files=sorted((root/"docs").rglob("*.md"))+[root/p for p in ["ROADMAP.md","ai-evals/README.md","apps/ai-service/README.md","apps/ai-service/AGENTS.md"]]
broken=[];whitespace=[];links=0
for p in files:
 fenced=False
 for number,line in enumerate(p.read_text().splitlines(),1):
  if line.rstrip()!=line:whitespace.append([str(p.relative_to(root)),number])
  if line.lstrip().startswith("```"):fenced=not fenced;continue
  if fenced:continue
  for target in re.findall(r"\[[^\]]+\]\(([^)]+)\)",line):
   target=unquote(target.strip().strip("<>").split("#")[0])
   if not target or re.match(r"^[a-zA-Z][a-zA-Z0-9+.-]*:",target):continue
   links+=1;path=Path(target) if target.startswith("/") else p.parent/target
   if not path.exists():broken.append([str(p.relative_to(root)),number,target])
source=json.loads((out/"source-audit.json").read_text());resource=json.loads((out/"db-resource-audit.json").read_text());trace=json.loads((out/"trace-audit.json").read_text());ledger=json.loads((out/"check-results.json").read_text())
required=["backend-unit-final","backend-types-final","backend-lint-release","frontend-unit-final","frontend-types-actions","frontend-lint-actions","python-unit-final","python-ruff-final","python-mypy-final","browser-actions-release","source-audit-release","db-resource-audit-complete","trace-audit-complete","owned-timeout-cleanup","owned-copy-cleanup"]+["regression-"+m+"-final" for m in ["public-turn","python-memory","python-checkpoint","python-memory-runtime","turn-reservation","turn-reservation-runtime"]]
latest={r["label"]:r["exitCode"] for r in ledger}
assert all(latest.get(n)==0 for n in required),[(n,latest.get(n)) for n in required if latest.get(n)!=0]
counts={"backend-unit-final":454,"browser-actions-release":7,"regression-public-turn-final":23,"regression-python-memory-final":19,"regression-python-checkpoint-final":22,"regression-python-memory-runtime-final":13,"regression-turn-reservation-final":15,"regression-turn-reservation-runtime-final":10}
for name,count in counts.items():assert re.search(r"Tests:\s+"+str(count)+r" passed, "+str(count)+r" total",(out/(name+".log")).read_text()),name
assert "37 passed, 37 total" in (out/"backend-unit-final.log").read_text()
assert "396 passed" in (out/"python-unit-final.log").read_text()
assert "pass 8" in (out/"frontend-unit-final.log").read_text()
assert "46 source files" in (out/"python-mypy-final.log").read_text()
assert "No lint issues found" in (out/"backend-lint-release.log").read_text()
assert "No ESLint warnings or errors" in (out/"frontend-lint-actions.log").read_text()
build=max(out.glob("build-resources-*.json"),key=lambda p:p.stat().st_mtime);data=json.loads(build.read_text());assert data["exitCode"]==0 and not data["timedOut"]
assert "Compiled successfully" in (out/("build-"+data["database"]+".log")).read_text()
assert "10 passed" in (out/("browser-"+data["database"]+".log")).read_text()
assert source["baselineFiles"]==626 and len(source["changedBaseline"])==14 and len(source["newSourceFiles"])==24 and not source["missing"]
for k in ["onlyAuthorizedBaselineChanges","pythonRuntimeScriptsLocksAndNetworkGuardUnchanged","existingMedusaModelsMigrationsAndSqlUnchanged","legacyEvalAndHeldOutUnchanged","backendRootDependenciesUnchanged"]:assert source[k]
code_whitespace=[]
for name,digest in source["releaseSourceHashes"].items():
 p=root/name;assert hashlib.sha256(p.read_bytes()).hexdigest()==digest,name
 for number,line in enumerate(p.read_text().splitlines(),1):
  if line.rstrip()!=line:code_whitespace.append([name,number])
# Unchanged legacy source whitespace is a baseline, not an unrelated cleanup.
changed=set(source["changedBaseline"]+source["newSourceFiles"])
assert not [r for r in code_whitespace if r[0] in changed],code_whitespace
for key in ["residualOwnedDatabases","aliveTestProcesses","residualNextListeners","remainingOwnedTemporaryCopies","readOnlySameDayTestNamespace"]:assert not resource[key],key
assert len(resource["catalogCounts"])==7 and not any(resource["catalogCounts"].values())
assert all(all(r["flags"].values()) for r in resource["reportedCleanupFlags"])
assert trace["noRawUserSourceAuthMemoryPayloadInTraces"] and trace["latestPrivacyDomRscStorageNineCategoriesPassed"]
for name in ["apps/backend/.env.template","apps/ai-service/.env.template"]:
 text=(root/name).read_text();assert "AI_PYTHON_CHECKPOINT_MODE=off" in text and "AI_PYTHON_MEMORY_MODE=off" in text
active=["docs/README.md","ROADMAP.md","docs/implementation/progress.md","docs/implementation/complete-pipeline.md","docs/implementation/python-ai-runbook.md","docs/implementation/python-checkpoint-runbook.md","docs/implementation/python-memory-runbook.md","docs/implementation/python-provider-policy-runbook.md","docs/implementation/architecture.md","docs/implementation/testing-strategy.md","docs/implementation/python-security-runbook.md"]
for name in active:
 top="\n".join((root/name).read_text().splitlines()[:14]);assert "PL08-S1" in top and "PL09" in top and "off" in top,name
master=(root/"docs/superpowers/plans/2026-10-06-complete-pipeline.md").read_text()
assert "- [ ] Full native+vector+memory application gate" in master
assert "- [ ] Full PL08/P04-T3 DoD:" in master and "- [ ] Full PL07/QA05 acceptance:" in master
session=(root/"docs/implementation/sessions/2026-10-13-20-pl08-s1.md").read_text();assert "Prompt đợt tiếp — PL09-S1" in session and "không chạy xuyên" in session.lower()
assert "no independent reviewer or subagent" in (out/"implementation-review.md").read_text()
visual=json.loads((out/"visual-review.json").read_text())
for image in visual["images"]:assert hashlib.sha256((out/image["name"]).read_bytes()).hexdigest()==image["sha256"]
result={"status":"verified","markdownFiles":len(files),"localLinks":links,"brokenLinks":broken,"trailingWhitespace":whitespace,"codeFilesChecked":len(source["releaseSourceHashes"]),"unchangedLegacyCodeWhitespace":code_whitespace,"successfulCommandsReviewed":required,"countsMatchRawLogs":True,"sourceManifestMatchesCurrentFiles":True,"defaultMemoryCheckpointOff":True,"sourceResourcesPrivacyConsistent":True,"visualHashesMatchReviewedArtifacts":True,"activeStatusPagesReviewed":active,"review":"scoped self-review; no independent reviewer","liveUserProductionGatesRemainSeparate":True,"nextBatch":"PL09-S1 metadata observability"}
report.write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n");print(json.dumps(result,ensure_ascii=False,indent=2))
assert not broken and not whitespace,(broken,whitespace)
