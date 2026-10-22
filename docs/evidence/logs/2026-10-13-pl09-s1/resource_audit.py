"""Read-only owned-resource audit. No env-file reading or shared cleanup."""
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
import time

OUT = Path(__file__).parent
ROOT = OUT.resolve().parents[3]
env = {"PATH": os.environ["PATH"], "PGPASSWORD": "", "PGCONNECT_TIMEOUT": "5",
       "PGOPTIONS": "-c default_transaction_read_only=on"}

def query(database, sql):
    p = subprocess.run(["rtk", "proxy", "psql", "-X", "-w", "-h", "127.0.0.1", "-p", "5432",
                        "-U", "ngockhanh", "-d", database, "-tA", "-v", "ON_ERROR_STOP=1", "-c", sql],
                       env=env, capture_output=True, text=True, timeout=15)
    p.check_returncode()
    return p.stdout.strip()

tables = ["product", "product_variant", "region", "inventory_item", "stock_location",
          "product_category", "product_collection"]
sql = "SELECT json_build_object(" + ",".join("'%s',(SELECT count(*) FROM %s)" % (t, t) for t in tables) + ")"
counts = json.loads(query("medusa_ai_dev_20261005_clean", sql))
role = query("medusa_ai_dev_20261005_clean", "SELECT current_user || ':' || current_setting('default_transaction_read_only')")
residual = query("postgres", "SELECT datname FROM pg_database WHERE datname LIKE 'medusa_ai_test_p04_20261013%' OR datname LIKE 'medusa_ai_checkpoint_test_20261013%'").splitlines()
assert role == "ngockhanh:on" and all(v == 0 for v in counts.values()) and not residual
owned_pids = []
for p in OUT.rglob("*.json"):
    try:
        item = json.loads(p.read_text())
        if isinstance(item, dict) and isinstance(item.get("ownedPythonPid"), int):
            owned_pids.append(item["ownedPythonPid"])
        if isinstance(item, dict) and isinstance(item.get("ownedProcessIds"), list):
            owned_pids.extend(pid for pid in item["ownedProcessIds"] if isinstance(pid, int))
    except (ValueError, OSError):
        pass
ps = subprocess.run(["rtk", "proxy", "ps", "-axo", "pid=,command="], capture_output=True, text=True, timeout=10)
ps.check_returncode()
rows = {int(match[1]): match[2] for line in ps.stdout.splitlines()
        if (match := re.match(r"\s*(\d+)\s+(.*)", line))}
pulls = [62033, 62054, 62112]
active_owned = [pid for pid in set(owned_pids) if pid in rows and "uvicorn" in rows[pid]]
active_pulls = [pid for pid in pulls if pid in rows and "docker" in rows[pid] and "pull" in rows[pid]]
telemetry_processes = [pid for pid, command in rows.items()
                      if re.search(r"/\.venv/bin/python\s+-m\s+uvicorn\s+telemetry_test_server:app\s+--host", command)]
assert not active_owned and not active_pulls
assert not telemetry_processes
states = list(Path("/private/tmp").glob("medusa-pl09-s1-langfuse-*/state.json"))
copies = list(Path("/private/tmp").glob("medusa-pl09-s1-package-*"))
assert not states and not copies
failed_fixture = Path(tempfile.gettempdir()) / "medusa-py03-policy-70sMg7"
assert not failed_fixture.exists()
preflight = json.loads((OUT / "docker-preflight.json").read_text())
project = preflight["project"]
docker = {"project": project, "status": "pending-daemon-unavailable", "imageCache": "may-remain-no-shared-prune"}
try:
    commands = {"containers": ["ps", "-a"], "networks": ["network", "ls"], "volumes": ["volume", "ls"]}
    for kind, args in commands.items():
        p = subprocess.run(["rtk", "proxy", "docker", *args, "--filter",
                            "label=com.docker.compose.project=" + project, "--format", "{{.ID}}"],
                           capture_output=True, text=True, timeout=10)
        if p.returncode:
            docker["failedReadOnlyOperation"] = kind
            break
        docker[kind] = p.stdout.strip().splitlines()
    else:
        assert not any(docker[k] for k in commands)
        docker["status"] = "owned-container-network-volume-absence-verified"
except subprocess.TimeoutExpired:
    docker["failedReadOnlyOperation"] = "daemon-timeout"
proof = {"mode": "read-only-no-dev-writes", "checkedAtUnix": time.time(), "database": "medusa_ai_dev_20261005_clean",
         "roleReadOnly": role, "catalogCounts": counts, "residualSameDayTestDBs": residual,
         "auditedOwnedPythonPids": sorted(set(owned_pids)), "residualOwnedPythonPids": active_owned,
         "terminatedOwnedPullPids": pulls, "residualExactPullPids": active_pulls,
         "residualTelemetryServerSignatures": telemetry_processes,
         "failedCheckOwnedFixtureRemoved": not failed_fixture.exists(),
         "generatedCredentialStates": [str(p) for p in states], "temporaryPackageCopies": [str(p) for p in copies],
         "docker": docker, "composeUp": "not-reached-during-pull", "hostFreeBytes": shutil.disk_usage(ROOT).free}
(OUT / "resource-audit-final.json").write_text(json.dumps(proof, indent=2) + "\n")
print(json.dumps(proof, indent=2))
