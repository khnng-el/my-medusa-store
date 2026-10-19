"""Fresh PL09 continuation audit, no env files, test execution or Docker mutations."""
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile
import time

OUT = Path(__file__).resolve().parent
BASE = OUT.parent
ROOT = OUT.parents[4]
env = {"PATH": os.environ["PATH"], "PGPASSWORD": "", "PGPASSFILE": "/dev/null",
       "PGCONNECT_TIMEOUT": "5", "PGOPTIONS": "-c default_transaction_read_only=on"}

def command(args, *, environment=None):
    p = subprocess.run(["rtk", "proxy", *args], cwd=ROOT, env=environment,
                       capture_output=True, text=True, timeout=20)
    if args[0] == "psql":
        index = len(list(OUT.glob("pg-query-*.log"))) + 1
        (OUT / ("pg-query-%d.log" % index)).write_text("STDOUT\n" + p.stdout + "\nSTDERR\n" + p.stderr + "\nEXIT " + str(p.returncode) + "\n")
    p.check_returncode()
    return p.stdout.strip()

def query(database, sql):
    return command(["psql", "-X", "-w", "-h", "127.0.0.1", "-p", "5432", "-U", "ngockhanh",
                    "-d", database, "-tA", "-v", "ON_ERROR_STOP=1", "-c", sql], environment=env)

tables = ["product", "product_variant", "region", "inventory_item", "stock_location",
          "product_category", "product_collection"]
sql = "SELECT json_build_object(" + ",".join("'%s',(SELECT count(*) FROM %s)" % (t, t) for t in tables) + ")"
counts = json.loads(query("medusa_ai_dev_20261005_clean", sql))
role = query("medusa_ai_dev_20261005_clean", "SELECT current_user || ':' || current_setting('default_transaction_read_only')")
residual = query("postgres", "SELECT datname FROM pg_database WHERE datname LIKE 'medusa_ai_test_p04_20261013%' OR datname LIKE 'medusa_ai_checkpoint_test_20261013%' OR datname LIKE 'medusa_ai_test_p04_20261014%' OR datname LIKE 'medusa_ai_checkpoint_test_20261014%'").splitlines()
assert role == "ngockhanh:on" and all(v == 0 for v in counts.values()) and not residual
owned_pids = set()
for p in BASE.rglob("*.json"):
    try:
        data = json.loads(p.read_text())
        if isinstance(data, dict):
            if isinstance(data.get("ownedPythonPid"), int):
                owned_pids.add(data["ownedPythonPid"])
            for pid in data.get("ownedProcessIds", []):
                if isinstance(pid, int):
                    owned_pids.add(pid)
    except (ValueError, OSError):
        pass
raw_ps = command(["ps", "-axo", "pid=,command="])
rows = {int(match[1]): match[2] for line in raw_ps.splitlines()
        if (match := re.match(r"\s*(\d+)\s+(.*)", line))}
active_owned = [pid for pid in owned_pids if pid in rows and "uvicorn" in rows[pid]]
active_telemetry = [pid for pid, line in rows.items()
                    if re.search(r"/\.venv/bin/python\s+-m\s+uvicorn\s+telemetry_test_server:app\s+--host", line)]
active_pulls = [pid for pid in [62033, 62054, 62112] if pid in rows and "docker" in rows[pid] and "pull" in rows[pid]]
states = [str(p) for p in Path("/private/tmp").glob("medusa-pl09-s1-langfuse-*/state.json")]
copies = [str(p) for p in Path("/private/tmp").glob("medusa-pl09-s1-package-*")]
failed_fixture = Path(tempfile.gettempdir()) / "medusa-py03-policy-70sMg7"
assert not active_owned and not active_telemetry and not active_pulls and not states and not copies and not failed_fixture.exists()
preflight = json.loads((OUT / "langfuse-preflight.json").read_text())
proof = {"checkedAtUnix": time.time(), "database": "medusa_ai_dev_20261005_clean", "mode": "SELECT-read-only",
         "roleReadOnly": role, "catalogCounts": counts, "residualSameDayTestDBs": residual,
         "auditedOwnedPythonPids": sorted(owned_pids), "residualOwnedPythonPids": active_owned,
         "residualTelemetrySignatures": active_telemetry, "residualExactPullPids": active_pulls,
         "generatedCredentialStates": states, "temporaryPackageCopies": copies,
         "failedCheckFixtureRemoved": not failed_fixture.exists(),
         "docker": preflight["docker"], "newOwnedResourcesCreated": True, "ownedLangfuseCleanupReceipt": json.loads((OUT / "langfuse-cleanup.json").read_text()),
         "imageCache": "retained pinned images; no shared prune; see docker-final-audit.json",
         "loopback13090Available": preflight["loopback13090Available"]}
(OUT / "resource-audit.json").write_text(json.dumps(proof, indent=2) + "\n")
versions = {name: command(args) for name, args in {
    "python": [str(ROOT / "apps/ai-service/.venv/bin/python"), "--version"],
    "node": ["node", "--version"], "pnpm": ["corepack", "pnpm", "--version"], "uv": ["uv", "--version"]}.items()}
assert versions["python"].startswith("Python 3.12.") and versions["pnpm"] == "10.11.1"
versions["packageManager"] = json.loads((ROOT / "package.json").read_text())["packageManager"]
(OUT / "runtime-versions.json").write_text(json.dumps(versions, indent=2) + "\n")
git = {"branch": command(["git", "branch", "--show-current"]), "head": command(["git", "rev-parse", "HEAD"])}
assert git["branch"] == "feat/p00-foundation" and git["head"] == "b08e6d9d3a8b75de2902e8a0cf4f9f179237b40c"
(OUT / "git-status.txt").write_text(command(["git", "status", "--short"]) + "\n")
(OUT / "git-preservation.json").write_text(json.dumps(git, indent=2) + "\n")
print(json.dumps({"catalogCounts": counts, "roleReadOnly": role, "residualTestDBs": residual,
    "auditedOwnedPythonPids": len(owned_pids), "residualPythonPids": active_owned,
    "newResourcesCreated": True, "dockerAudit": "see-docker-final-audit.json", "versions": versions}, indent=2))
