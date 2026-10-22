from pathlib import Path
import json,math
from medusa_ai.retrieval import Bm25Index
root=Path(__file__).resolve().parents[4]
out=root/"docs/evidence/logs/2026-10-07-py03-s1"
data=json.loads((out/"bm25-ts-golden.json").read_text());index=Bm25Index(data["passages"])
rows=[]
for case in data["rows"]:
 actual=index.rank(case["query"]); expected=case["ranked"]
 assert [p["passageId"] for p,_ in actual] == [row["passage"]["passageId"] for row in expected],case["id"]
 assert all(p == row["passage"] and math.isclose(score,row["score"],rel_tol=1e-12,abs_tol=1e-12) for (p,score),row in zip(actual,expected,strict=True)),case["id"]
 rows.append({"id":case["id"],"query":case["query"],"passageIds":[p["passageId"] for p,_ in actual],"parity":True})
result={"level":"offline-TS-Python-BM25-rank-parity-not-model-quality","cases":len(rows),"rows":rows}
(out/"bm25-parity-results.json").write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n")
print("Python/TS dev rankings matched:",len(rows))
