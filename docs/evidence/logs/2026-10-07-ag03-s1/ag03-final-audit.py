from pathlib import Path
import json,hashlib,re
root=Path("/Users/ngockhanh/Documents/my-medusa-store")
out=root/"docs/evidence/logs/2026-10-07-ag03-s1"
digest=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
source=json.loads((out/"source-hashes.json").read_text())["files"]
assert all(digest(root/name)==value for name,value in source.items())
ledger=json.loads((out/"check-results.json").read_text())
expectedFailures={"advisor-red":1,"typecheck-first":2,"unit-regression-first":1,"runner-red":1}
assert len({x["label"] for x in ledger})==len(ledger)
for item in ledger:
 assert item["cwd"]==str(root/"apps/backend")
 assert (out/(item["label"]+".log")).is_file()
 assert item["exitCode"]==expectedFailures.get(item["label"],0),item
assert "375 passed, 375 total" in (out/"unit-checkpoint.log").read_text()
required={"advisor-integration-first":15,"product-regression":23,"adapters-regression":21,"foundation-regression":4,"combined-source-acceptance":16,"knowledge-regression":19}
for name,count in required.items():
 assert re.search(r"Tests:\s+"+str(count)+r" passed, "+str(count)+r" total",(out/(name+".log")).read_text()),name
assert json.loads((out/"dev-audit.log").read_text().strip())==dict.fromkeys(["product","product_variant","region","inventory_item","stock_location","product_category","product_collection"],0)
assert (out/"pg-test-audit.log").read_text().strip()=="0"
assert not (out/"resources-after-combined.log").read_text().strip()
assert not list((root/"apps/backend/.cache/knowledge-writer-locks").iterdir())
docs=sorted((root/"docs").rglob("*.md"))+[root/"ROADMAP.md",root/"ai-evals/README.md"]
helpers=[out/name for name in ["ag03-check.py","ag03-audit.py","ag03-docs-qa.py","ag03-final-audit.py"]]
hashes={str(p.relative_to(root)):digest(p) for p in docs+helpers}
(out/"artifact-hashes.json").write_text(json.dumps({"algorithm":"sha256","phase":"AG-03-S1","sourceManifest":"source-hashes.json","files":hashes,"actualEnvRead":False,"heldOutRead":False},indent=2)+"\n")
print(json.dumps({"ledgerEntriesBeforeThisAudit":len(ledger),"retainedExpectedFailures":expectedFailures,"currentSourceFilesVerified":len(source),"markdownFilesHashed":len(docs),"evidenceHelpersHashed":len(helpers),"unitTests":375,"integrationCounts":required,"devCatalogEmpty":True,"testResourcesEmpty":True,"commitPushReset":False},indent=2))
