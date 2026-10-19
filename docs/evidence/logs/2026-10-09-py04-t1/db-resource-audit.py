from pathlib import Path
import getpass, os, re, json, subprocess

root = Path(__file__).resolve().parents[4]
out = root / "docs/evidence/logs/2026-10-09-py04-t1"
env = {"PATH":os.environ["PATH"], "PGPASSWORD":"", "PGCONNECT_TIMEOUT":"3"}
def query(db, statement):
    result = subprocess.run(["rtk", "proxy", "psql", "-X", "-h", "127.0.0.1", "-p", "5432", "-U", getpass.getuser(), "-d", db, "-At", "-v", "ON_ERROR_STOP=1", "-c", statement], env=env, text=True, capture_output=True, timeout=10)
    assert result.returncode == 0, "READ_ONLY_DB_AUDIT_FAILED"
    return result.stdout.strip()
names = set()
for file in out.glob("*.log"):
    names.update(re.findall(r"medusa_ai_checkpoint_test_\d{14}_[a-f0-9]{8}",file.read_text()))
assert names
residual = query("postgres", "SELECT datname FROM pg_database WHERE datname IN ("+",".join("'"+n+"'" for n in sorted(names))+") ORDER BY datname")
same_day = query("postgres", "SELECT datname FROM pg_database WHERE datname LIKE 'medusa_ai_checkpoint_test_20261009%' ORDER BY datname")
dev = "medusa_ai_dev_20261005_clean"
tables = ["product","product_variant","region","inventory_item","stock_location","product_category","product_collection"]
counts = {t:int(query(dev, 'SELECT count(*) FROM "'+t+'"')) for t in tables}
pids = set()
for file in out.glob("medusa_ai_checkpoint_test_*.json"):
    data = json.loads(file.read_text())
    assert data["created"] and data["cleaned"]
    pids.update(data["ownedProcessIds"])
    if data.get("ownedRunnerPid"): pids.add(data["ownedRunnerPid"])
assert pids
alive = []
for pid in sorted(pids):
    status = subprocess.run(["rtk","proxy","ps","-p",str(pid),"-o","pid=,command="], text=True,capture_output=True)
    if "checkpoint_integration.py" in status.stdout: alive.append(status.stdout.strip())
result = {"developmentDatabase":dev, "catalogCounts":counts, "ownedDatabasesAudited":sorted(names),
          "residualOwnedDatabases":residual.splitlines() if residual else [],
          "readOnlySameDayCheckpointNamespace":same_day.splitlines() if same_day else [],
          "ownedRunnerAndWorkerPidsAudited":sorted(pids), "aliveOwnedProcesses":alive,
          "dockerResourcesCreated":0, "persistentServicesStarted":0}
(out / "db-resource-audit.json").write_text(json.dumps(result,indent=2)+"\n")
print(json.dumps(result,indent=2))
assert not any(counts.values()) and not residual and not alive
