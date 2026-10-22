from pathlib import Path
import hashlib,json,zipfile,email,importlib.metadata,platform,subprocess
root=Path("/Users/ngockhanh/Documents/my-medusa-store")
out=root/"docs/evidence/logs/2026-10-07-py01"
digest=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
old=json.loads((out/"typescript-baseline-hashes.json").read_text())
assert len(old)==117
changed=[p for p,v in old.items() if digest(root/p)!=v]
assert not changed,changed
smoke=json.loads((out/"python-smoke-release.json").read_text())
source=root/"apps/ai-service/src/medusa_ai"
assert all(digest(source/p)==v for p,v in smoke["sourceHashes"].items())
assert smoke["cases"]==4 and smoke["llmApiCalls"]==0 and smoke["heldOutRead"] is False
for record,counts in zip(smoke["records"],[(1,0),(4,2),(3,1),(4,3)],strict=True):
 u=record["result"]["usage"]
 assert (u["modelCalls"],u["toolCalls"])==counts
 assert u["costUsd"] is None and record["semanticAudit"]=="pending"
 assert all(set(e)<={"stage","agent","promptVersion","configurationId","status","durationMs","model","code","tool","branch","sender","traceId","taskId","parentTaskId","handoffStatus","factCount","quoteCount","passageCount","adviceStatus","selectionCount","supportStatus","claimCount"} for e in record["trace"])
golden=json.loads((root/"apps/ai-service/tests/fixtures/grounding-golden.json").read_text())
assert len(golden["cases"])==32 and golden["heldOutRead"] is False
assert all(digest(root/"apps/backend/src/lib/ai"/p)==v for p,v in golden["sourceHashes"].items())
prompts=json.loads((out/"prompt-source-hashes.json").read_text())
assert all(digest(root/p)==v for p,v in prompts.items())
ledger=json.loads((out/"check-results.json").read_text())
expected={x:1 for x in ["grounding-red","graph-red","api-red","python-lint-first","python-static-first","python-static-repair","boundary-red","smoke-red","timestamp-red","product-done-red","python-format-release"]}
assert len({x["label"] for x in ledger})==len(ledger)
for item in ledger:
 assert (out/(item["label"]+".log")).is_file(),item["label"]
 assert item["exitCode"]==expected.get(item["label"],0),item
 assert item["cwd"] in [str(root),str(root/"apps/backend"),str(root/"apps/ai-service")]
assert "90 passed" in (out/"python-tests-completion.log").read_text()
assert "375 passed, 375 total" in (out/"ts-regression.log").read_text()
assert json.loads((out/"dev-audit.log").read_text())==dict.fromkeys(["product","product_variant","region","inventory_item","stock_location","product_category","product_collection"],0)
http=json.loads((out/"http-runtime.json").read_text());assert http["processStopped"] is True
assert [x["status"] for x in http["checks"]]==[200,503,503]
wheel=Path("/private/tmp/medusa-ai-py01-dist-final/medusa_ai_service-0.1.0-py3-none-any.whl")
with zipfile.ZipFile(wheel) as z:
 for p in source.rglob("*.py"):
  assert hashlib.sha256(z.read("medusa_ai/"+str(p.relative_to(source)))).hexdigest()==digest(p),str(p)
 metadata=email.message_from_bytes(z.read("medusa_ai_service-0.1.0.dist-info/METADATA"))
 assert ">=3.12" in metadata["Requires-Python"] and "<3.13" in metadata["Requires-Python"]
package_dir=root/"apps/ai-service"
files=sorted(source.rglob("*.py"))+sorted((package_dir/"tests").rglob("*.py"))+[package_dir/p for p in ["pyproject.toml","uv.lock",".python-version",".env.template","tests/fixtures/grounding-golden.json"]]
files+=sorted((root/"docs").rglob("*.md"))+[root/p for p in ["ROADMAP.md","ai-evals/README.md","apps/ai-service/README.md","apps/ai-service/AGENTS.md",".gitignore","apps/backend/src/scripts/ai-python-contract-export.ts","apps/backend/src/scripts/ai-python-smoke-verify.ts"]]
helpers=[out/p for p in ["py01-check.py","py01-http-probe.py","py01-docs-qa.py","py01-final-audit.py"]]
hashes={str(p.relative_to(root)):digest(p) for p in files+helpers}
result={"phase":"PY01","files":hashes,"typescriptBaselineFilesVerified":len(old),"typescriptBaselineChanged":changed,"pythonSmokeSourceFilesVerified":len(smoke["sourceHashes"]),"goldenCases":len(golden["cases"]),"pythonTests":90,"typescriptUnitTests":375,"devCatalogEmpty":True,"pythonRuntimeProcessesStopped":True,"checkpointPersistence":False,"medusaPythonBridge":False,"llmApiCalls":0,"heldOutRead":False,"actualEnvFilesRead":False,"externalTracingDisabled":True,"ledgerEntriesBeforeThisAudit":len(ledger),"expectedFailureLabels":expected,"wheelHash":digest(wheel),"pythonVersion":platform.python_version(),"packages":{name:importlib.metadata.version(name) for name in ["medusa-ai-service","langgraph","langsmith","fastapi","pydantic","uvicorn","pytest","ruff","mypy"]}}
(out/"artifact-hashes.json").write_text(json.dumps(result,indent=2)+"\n")
print(json.dumps({k:v for k,v in result.items() if k!="files"},indent=2))
