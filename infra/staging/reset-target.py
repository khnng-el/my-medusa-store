#!/usr/bin/env python3
"""Reset an OWNED restore target after an interrupted restore: drop and recreate medusa_staging, delete its Qdrant collections.
Usage: reset-target.py <compose-project> <env-file> --yes. Refuses unless the postgres/qdrant containers carry ai.owner=<project>
and the database marker is absent, "pl10:<project>" or "pl10:<project>:restoring"; never touches another project's marker."""
import json, re, subprocess, sys
from pathlib import Path

T, ENVF = sys.argv[1], Path(sys.argv[2])
if "--yes" not in sys.argv:
    sys.exit("reset refused: pass --yes (this DROPS the target database)")


def run(*a):
    r = subprocess.run(a, capture_output=True, text=True)
    return r.returncode, r.stdout.strip(), r.stderr.strip()


for svc in ("postgres", "qdrant"):
    rc, owner, _ = run("docker", "inspect", "-f", '{{index .Config.Labels "ai.owner"}}', f"{T}-{svc}-1")
    if rc or owner != T:
        sys.exit(f"reset refused: {svc} is not owned by {T}")
psql = lambda sql, db="postgres": run("docker", "exec", f"{T}-postgres-1", "psql", "-U", "postgres", "-d", db, "-At", "-v", "ON_ERROR_STOP=1", "-c", sql)
rc, marker, _ = psql("select coalesce(shobj_description(oid,'pg_database'),'') from pg_database where datname='medusa_staging'")
if rc or marker not in ("", f"pl10:{T}", f"pl10:{T}:restoring"):
    sys.exit("reset refused: database marker belongs to another namespace")
psql("select pg_terminate_backend(pid) from pg_stat_activity where datname='medusa_staging' and pid <> pg_backend_pid()")
for sql in ("drop database if exists medusa_staging", "create database medusa_staging"):
    rc, _, err = psql(sql)
    if rc:
        sys.exit("reset failed: " + err[:200])
m = re.search(r"^PL10_AI_IMAGE=(.*)$", ENVF.read_text(), re.M)
ai = m.group(1).strip() if m else "pl10s1/ai-service:staging"
code = ("import httpx;c=httpx.Client(base_url='http://qdrant:6333',timeout=20);"
        "names=[x['name'] for x in c.get('/collections').json()['result']['collections']];"
        "[c.delete('/collections/'+n) for n in names];print(len(names))")
rc, out, err = run("docker", "run", "--rm", "--network", f"{T}_internal", "--entrypoint", "python", ai, "-c", code)
print(json.dumps({"reset": T, "qdrantCollectionsDeleted": out if rc == 0 else f"failed: {err[:100]}"}))
