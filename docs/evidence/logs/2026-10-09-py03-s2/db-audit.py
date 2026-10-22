from pathlib import Path
import subprocess,json,os,re
root=Path("/Users/ngockhanh/Documents/my-medusa-store")
out=root/"docs/evidence/logs/2026-10-09-py03-s2"
user=__import__("getpass").getuser()
assert re.fullmatch(r"[a-zA-Z_][a-zA-Z0-9_-]{0,62}",user)
env={"PATH":os.environ["PATH"],"PGPASSWORD":"","PGCONNECT_TIMEOUT":"5"}
def query(db,sql):
 r=subprocess.run(["psql","-X","-h","localhost","-p","5432","-U",user,"-d",db,"-At","-v","ON_ERROR_STOP=1","-c",sql],env=env,text=True,capture_output=True,timeout=10)
 assert r.returncode==0,"READ_ONLY_PG_AUDIT_FAILED"
 return r.stdout.strip()
names=set()
for log in out.rglob("*.log"):
 names.update(re.findall(r"medusa_ai_test_p(?:03|04)_\d{14}_[a-f0-9]{8}",log.read_text()))
assert names
owned=sorted(names | {n+"-template" for n in names})
assert all(re.fullmatch(r"medusa_ai_test_p(?:03|04)_\d{14}_[a-f0-9]{8}(?:-template)?",n) for n in owned)
residual=query("postgres","SELECT datname FROM pg_database WHERE datname IN ("+",".join("'"+n+"'" for n in owned)+")")
same_day=query("postgres","SELECT datname FROM pg_database WHERE datname LIKE 'medusa_ai_test_p04_20261009%' ORDER BY datname")
counts={t:int(query("medusa_ai_dev_20261005_clean",'SELECT count(*) FROM "'+t+'"')) for t in ["product","product_variant","region","inventory_item","stock_location","product_category","product_collection"]}
result={"developmentDatabase":"medusa_ai_dev_20261005_clean","catalogCounts":counts,"ownedTestDatabaseNamesAudited":owned,"residualOwnedDatabases":residual.splitlines() if residual else []}
result["readOnlySameDayTestNamespaceAudit"] = same_day.splitlines() if same_day else []
(out/"db-audit.json").write_text(json.dumps(result,indent=2)+"\n")
print(json.dumps(result,indent=2))
assert not any(counts.values()) and not residual
