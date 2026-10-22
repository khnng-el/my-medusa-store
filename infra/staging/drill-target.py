#!/usr/bin/env python3
"""Minimal owned restore target for fault drills: network + postgres + qdrant containers named like a compose project.
Usage: drill-target.py create <project> [--pg-image IMG] [--qdrant-image IMG] [--pg-tmpfs-mb N]
       drill-target.py destroy <project>
All resources carry label ai.owner=<project>. The project name must start with pl10s2drl."""
import re, secrets, subprocess, sys, time

action, project = sys.argv[1], sys.argv[2]
if not re.fullmatch(r"pl10s2drl[a-z0-9]+", project):
    sys.exit("drill project must match pl10s2drl[a-z0-9]+")
opts = dict(zip(sys.argv[3::2], sys.argv[4::2]))
label = f"ai.owner={project}"
net = f"{project}_internal"


def sh(*a, check=True):
    r = subprocess.run(a, capture_output=True, text=True)
    if check and r.returncode:
        sys.exit(f"{a[1]} failed: {r.stderr[:200]}")
    return r.stdout.strip()


if action == "destroy":
    for svc in ("postgres", "qdrant"):
        sh("docker", "rm", "-f", f"{project}-{svc}-1", check=False)
    sh("docker", "network", "rm", net, check=False)
    print("destroyed", project)
    sys.exit(0)

pg = opts.get("--pg-image", "postgres:17.6-alpine")
qd = opts.get("--qdrant-image", "qdrant/qdrant:v1.16.3")
sh("docker", "network", "create", "--internal", "--label", label, net)
args = ["docker", "run", "-d", "--name", f"{project}-postgres-1", "--label", label, "--network", net, "--network-alias", "postgres",
        "-e", f"POSTGRES_PASSWORD={secrets.token_hex(8)}", "-e", "POSTGRES_DB=medusa_staging", "--memory", "512m"]
if "--pg-tmpfs-mb" in opts:
    args += ["--tmpfs", f"/var/lib/postgresql/data:rw,size={opts['--pg-tmpfs-mb']}m,uid=70,gid=70,mode=0700"]
sh(*args, pg)
sh("docker", "run", "-d", "--name", f"{project}-qdrant-1", "--label", label, "--network", net, "--network-alias", "qdrant", "--memory", "512m", qd)
for _ in range(60):
    if sh("docker", "exec", f"{project}-postgres-1", "pg_isready", "-U", "postgres", "-d", "medusa_staging", check=False).endswith("accepting connections"):
        break
    time.sleep(1)
print("created", project, pg, qd)
