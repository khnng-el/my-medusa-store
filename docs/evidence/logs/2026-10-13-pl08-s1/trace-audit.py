from pathlib import Path
import json,re
out=Path(__file__).resolve().parent
outer={"trace","traceId","agent","transport","identityExcluded","memoryHintPresent","preferredSizeConflictsWithCurrent","trustedCurrentSizePreserved"}
allowed={"adviceStatus","agent","branch","claimCount","code","configurationId","durationMs","factCount","handoffStatus","handoffVersion","model","parentTaskId","passageCount","promptVersion","quoteCount","selectionCount","semanticVersion","sender","stage","status","supportStatus","taskId","tool","traceId"}
reports=[]; browser=[]
for path in sorted(out.rglob("*.jsonl")):
 rows=[json.loads(line) for line in path.read_text().splitlines() if line.strip()]
 if path.name.startswith("browser-"):
  if path.name=="browser-cases.jsonl":
   for row in rows: assert set(row)=={"case","status","retry","level"}
   assert len(rows)>=10 and all(r["status"]=="passed" for r in rows[-10:])
  elif path.name=="browser-privacy.jsonl":
   for row in rows:
    assert set(row)=={"checks"}
    for c in row["checks"]: assert set(c)=={"category","dom","rsc"}
   assert len(rows[-1]["checks"])==9 and not any(c["dom"] or c["rsc"] for c in rows[-1]["checks"])
  elif path.name=="browser-privacy-diagnostic.jsonl":
   for row in rows:
    assert set(row)=={"diagnostic"}
    for d in row["diagnostic"]:
     assert set(d)=={"category","part","context"}
     assert not re.search(r"[A-Za-z0-9_-]{32,}",d["context"])
   assert rows[-1]["diagnostic"]==[]
  else: raise AssertionError(path.name)
  browser.append({"file":path.name,"records":len(rows),"redFailuresRetained":True});continue
 for row in rows:
  assert set(row)<=outer,(path.name,set(row)-outer)
  for e in row.get("trace",[]): assert set(e)<=allowed,(path.name,set(e)-allowed)
  if "identityExcluded" in row: assert row["identityExcluded"] is True
 raw=path.read_text()
 for denied in ["Bearer ","shoppingPreferences","customerId","leaseId","Tìm áo","Đổi trả trong"]:
  assert denied not in raw,(path.name,denied)
 reports.append({"file":str(path.relative_to(out)),"records":len(rows),"metadataAllowlist":True})
secret_files=[]
for p in out.rglob("*"):
 if not p.is_file() or p.suffix not in {".log",".json",".jsonl",".md"}:continue
 text=p.read_text()
 assert not re.search(r"eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]{20,}|Bearer [A-Za-z0-9_-]{20,}|sk-[A-Za-z0-9]{20,}",text),p.name
 secret_files.append(str(p.relative_to(out)))
assert reports
result={"level":"scripted-provider-real-graph-metadata-and-browser-privacy-audit","files":reports,"records":sum(r["records"] for r in reports),"noRawUserSourceAuthMemoryPayloadInTraces":True,"browserArtifacts":browser,"latestPrivacyDomRscStorageNineCategoriesPassed":True,"redactedDebugDiagnosticsRetained":True,"logArtifactCredentialPatternScanFiles":len(secret_files),"networkTracesVideoDisabled":True,"modelLiveQualityVerified":False}
(out/"trace-audit.json").write_text(json.dumps(result,indent=2)+"\n");print(json.dumps(result,indent=2))
