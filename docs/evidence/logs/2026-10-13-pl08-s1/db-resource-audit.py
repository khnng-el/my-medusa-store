from datetime import datetime, timezone
from pathlib import Path
import getpass
import json
import os
import re
import subprocess


root = Path(__file__).resolve().parents[4]
out = root / "docs/evidence/logs/2026-10-13-pl08-s1"
role = getpass.getuser()
assert role == "ngockhanh", "Unexpected local PostgreSQL role"
env = {
    "PATH": os.environ["PATH"],
    "PGPASSWORD": "",
    "PGCONNECT_TIMEOUT": "3",
    "PGOPTIONS": "-c default_transaction_read_only=on",
}


def query(database, statement):
    result = subprocess.run(
        ["rtk", "proxy", "psql", "-X", "-h", "127.0.0.1", "-p", "5432",
         "-U", role, "-d", database, "-At", "-v", "ON_ERROR_STOP=1", "-c", statement],
        env=env, text=True, capture_output=True, timeout=10,
    )
    assert result.returncode == 0, "READ_ONLY_DB_AUDIT_FAILED"
    return result.stdout.strip()


name_pattern = re.compile(r"medusa_ai_(?:checkpoint_test|test_p04)_20261013\d{6}_[a-f0-9]{8}")
names = set()
pids = set()
ports = set()
reported_flags = []
regression_pid_reporting_gaps = []
excluded = {"db-resource-audit.json", "db-resource-audit.log", "db-cleanup.json", "db-cleanup.log"}
for file in sorted(out.rglob("*")):
    if not file.is_file() or file.suffix not in {".log", ".json"} or file.name in excluded:
        continue
    content = file.read_text()
    if file.name.startswith("next-"):
        ports.update(int(p) for p in re.findall(r"Local:\s+http://127\.0\.0\.1:(\d+)", content))
    names.update(name_pattern.findall(content))
    pids.update(int(pid) for pid in re.findall(r"\(node:(\d+)\)", content))
    if file.suffix != ".json":
        continue
    data = json.loads(content)
    if not isinstance(data, dict):
        continue
    pids.update(data.get("ownedProcessIds", []))
    if data.get("ownedPort"): ports.add(data["ownedPort"])
    for key in ["ownedNextPid", "ownedBrowserRunnerPid", "ownerPid", "browserPid"]:
        if data.get(key): pids.add(data[key])
    if data.get("ownedPythonPid"):
        pids.add(data["ownedPythonPid"])
    if data.get("ownedRunnerPid"):
        pids.add(data["ownedRunnerPid"])
    for case in data.get("cases", []):
        if isinstance(case, dict) and case.get("ownedRunnerPid"):
            pids.add(case["ownedRunnerPid"])
    flags = {key: data[key] for key in ("created", "cleaned", "checkpointCleaned", "processStopped", "pythonStopped", "stopped") if key in data}
    if flags:
        reported_flags.append({"file": str(file.relative_to(out)), "flags": flags})
    if file.parent.name in {"bridge", "policy", "native", "memory-runtime", "public-security", "reservation-runtime"} and "processStopped" in data and not data.get("ownedProcessIds") and not data.get("ownedPythonPid"):
        regression_pid_reporting_gaps.append(str(file.relative_to(out)))

assert names and pids, "Missing exact ownership evidence"
checkpoint_names = sorted(name for name in names if "checkpoint_test" in name)
medusa_names = sorted(name for name in names if "test_p04" in name)
owned_names = sorted(names | {name + "-template" for name in medusa_names})
assert all(len(name) <= 63 for name in owned_names)
literals = ",".join("'" + name + "'" for name in owned_names)
residual = json.loads(query("postgres", "SELECT COALESCE(json_agg(row_to_json(t)), '[]'::json) FROM "
    "(SELECT d.datname, pg_get_userbyid(d.datdba) AS owner, "
    "(SELECT count(*) FROM pg_stat_activity a WHERE a.datname=d.datname) AS connections "
    "FROM pg_database d WHERE d.datname IN (" + literals + ") ORDER BY d.datname) t"))
same_day = query("postgres", "SELECT datname FROM pg_database WHERE datname LIKE "
    "'medusa_ai_checkpoint_test_20261013%' OR datname LIKE 'medusa_ai_test_p04_20261013%' ORDER BY datname")
database_identity = json.loads(query("postgres", "SELECT json_build_object('role', current_user, "
    "'serverVersion', current_setting('server_version'), 'readOnly', current_setting('default_transaction_read_only'))"))
dev = "medusa_ai_dev_20261005_clean"
tables = ["product", "product_variant", "region", "inventory_item", "stock_location", "product_category", "product_collection"]
counts = {table: int(query(dev, 'SELECT count(*) FROM "' + table + '"')) for table in tables}

processes = subprocess.run(["rtk", "proxy", "ps", "-axo", "pid=,ppid=,command="], text=True,
    capture_output=True, timeout=10)
assert processes.returncode == 0, "PROCESS_AUDIT_FAILED"
signatures = {
    "ui-python": "uvicorn ui_test_server:app",
    "ui-browser": "scripts/ai-browser-runner.cjs",
    "ui-jest": "integration-tests/ai-pipeline/storefront-ui.spec.ts",
    "owned-next": "medusa-pl08-s1-next-",
    "storage-runner": "scripts/checkpoint_integration.py",
    "native-db-runner": "scripts/checkpoint_resume_integration.py",
    "checkpoint-worker": "checkpoint_integration.py --worker",
    "policy-test-server": "uvicorn policy_test_server:app",
    "bridge-test-server": "uvicorn bridge_test_server:app",
    "checkpoint-test-server": "uvicorn checkpoint_test_server:app",
    "reservation-server": "uvicorn reservation_test_server:app",
    "public-jest-suite": "integration-tests/ai-pipeline/public-turn.spec.ts",
    "reservation-jest-suite": "integration-tests/ai-pipeline/turn-reservation-runtime.spec.ts",
    "turn-reload": "integration-tests/ai-turn-reload.ts",
    "memory-jest-suite": "integration-tests/ai-pipeline/python-memory.spec.ts",
    "memory-runtime-jest-suite": "integration-tests/ai-pipeline/python-memory-runtime.spec.ts",
    "preference-reload": "ts-node/dist/bin.js --transpile-only --project tsconfig.json integration-tests/ai-preference-reload.ts",
    "native-jest-suite": "jest --runInBand --runTestsByPath integration-tests/ai-pipeline/python-checkpoint.spec.ts",
}
alive_tests = []
reused_pids = []
for line in processes.stdout.splitlines():
    match = re.match(r"\s*(\d+)\s+(\d+)\s+(.*)", line)
    if not match:
        continue
    pid, parent, command = int(match[1]), int(match[2]), match[3]
    tags = [tag for tag, signature in signatures.items() if signature in command]
    # Only output IDs and known test labels, never arbitrary process arguments.
    if tags:
        alive_tests.append({"pid": pid, "parentPid": parent, "testSignatures": tags, "pidRecorded": pid in pids})
    elif pid in pids:
        reused_pids.append(pid)

listeners=[]
for port in sorted(ports):
    probe=subprocess.run(["rtk","proxy","lsof","-nP","-iTCP:"+str(port),"-sTCP:LISTEN","-t"],capture_output=True,text=True,timeout=5)
    assert probe.returncode in {0,1}
    if probe.stdout.strip(): listeners.append({"port":port,"listenerPids":[int(p) for p in probe.stdout.split()]})
result = {
    "auditedAtUtc": datetime.now(timezone.utc).isoformat(),
    "auditMode": "read-only-no-drops-no-process-signals",
    "databaseIdentity": database_identity,
    "developmentDatabase": dev,
    "catalogCounts": counts,
    "ownedCheckpointDatabases": checkpoint_names,
    "ownedMedusaDatabases": medusa_names,
    "ownedTemplateDatabases": [name + "-template" for name in medusa_names],
    "residualOwnedDatabases": residual,
    "readOnlySameDayTestNamespace": same_day.splitlines() if same_day else [],
    "ownedPidsAudited": sorted(pids),
    "ownedNextPortsAudited": sorted(ports),
    "residualNextListeners": listeners,
    "aliveTestProcesses": alive_tests,
    "recordedPidCurrentlyUnrelated": reused_pids,
    "reportedCleanupFlags": reported_flags,
    "regressionChildPidNotReported": regression_pid_reporting_gaps,
    "regressionProcessAuditMethod": "reported stopped flag plus current known test-server signature scan",
    "dockerResourcesCreated": 0,
    "persistentServicesStarted": 0,
    "remainingOwnedTemporaryCopies": [str(p) for prefix in ["medusa-pl08-s1-next-", "medusa-pl08-s1-check-"] for p in Path("/private/tmp").glob(prefix+"*")],
}
(out / "db-resource-audit.json").write_text(json.dumps(result, indent=2) + "\n")
print(json.dumps({key: value for key, value in result.items() if key != "reportedCleanupFlags"}, indent=2))
assert database_identity["role"] == role and database_identity["readOnly"] == "on"
assert not any(counts.values()) and not residual and not alive_tests
assert all(all(record["flags"].values()) for record in reported_flags)

assert not result["remainingOwnedTemporaryCopies"]

assert not listeners and not result["readOnlySameDayTestNamespace"]
