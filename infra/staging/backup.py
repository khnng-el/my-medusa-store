#!/usr/bin/env python3
"""Backup of an owned staging stack: Postgres custom-format dump + Qdrant snapshots + manifest with checksums.
Usage: backup.py <compose-project> <env-file> <out-dir>. The manifest holds no secrets. Redis is not backed up
(admission counters only). Run from the repo root."""
import hashlib, json, re, subprocess, sys, time
from pathlib import Path

P, ENVF, OUT = sys.argv[1], Path(sys.argv[2]), Path(sys.argv[3])
ROOT = Path(__file__).resolve().parents[2]
TABLES = ["ai_conversation", "ai_message", "ai_turn_execution", "ai_preference", "product", "product_variant", "sales_channel",
          "region", "api_key", "publishable_api_key_sales_channel", "product_sales_channel", "mikro_orm_migrations"]


def fail(msg):
    """A failed backup must never look like a complete one: remove what this run created."""
    import shutil
    if "CREATED" in globals() and CREATED and OUT.exists():
        shutil.rmtree(OUT, ignore_errors=True)
    sys.exit("backup failed, partial output removed: " + msg)


def run(*args, **kw):
    r = subprocess.run(args, capture_output=True, text=True, **kw)
    if r.returncode != 0:
        fail(f"command failed: {args[0]} {args[1] if len(args) > 1 else ''}: {(r.stderr.strip().splitlines() or [''])[-1][:200]}")
    return r.stdout


def env(key):
    m = re.search(rf"^{key}=(.*)$", ENVF.read_text(), re.M)
    return m.group(1).strip() if m else ""


def psql(sql, db="medusa_staging"):
    return run("docker", "exec", f"{P}-postgres-1", "psql", "-U", "postgres", "-d", db, "-At", "-v", "ON_ERROR_STOP=1", "-c", sql).strip()


def sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


# 1. Source must be the owned stack: container label and database marker.
owner = run("docker", "inspect", "-f", '{{index .Config.Labels "ai.owner"}}', f"{P}-postgres-1").strip()
marker = psql("select shobj_description(oid,'pg_database') from pg_database where datname='medusa_staging'", "postgres")
if owner != P or marker != f"pl10:{P}":
    sys.exit("backup source refused: not an owned staging stack")

CREATED = not OUT.exists()
OUT.mkdir(parents=True, exist_ok=True, mode=0o700)
OUT.chmod(0o700)
started = time.time()

# 2. One REPEATABLE READ session exports a snapshot; the dump (pg_dump --snapshot) and every manifest checksum read that
#    same snapshot, so counts/md5 in the manifest describe exactly what the dump contains even while the source takes writes.
session = subprocess.Popen(["docker", "exec", "-i", f"{P}-postgres-1", "psql", "-U", "postgres", "-d", "medusa_staging", "-At", "-v", "ON_ERROR_STOP=1"],
                           stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, bufsize=1)


def snap(sql):
    session.stdin.write(sql.rstrip(";") + ";\nselect '<<END>>';\n")
    session.stdin.flush()
    lines = []
    while True:
        line = session.stdout.readline()
        if not line:
            fail("snapshot session ended unexpectedly: " + " ".join(lines)[:200])
        line = line.rstrip("\n")
        if line == "<<END>>":
            return "\n".join(l for l in lines if l not in ("BEGIN", "COMMIT")).strip()
        lines.append(line)


snap("begin isolation level repeatable read, read only")
snapshot_id = snap("select pg_export_snapshot()")
tables = {}
for t in TABLES:
    count, md5 = snap(f"select count(*), coalesce(md5(string_agg(x::text, '|' order by x::text)), '') from {t} x").split("|")
    tables[t] = {"rows": int(count), "md5": md5}
migrations = snap("select name from mikro_orm_migrations order by name").split("\n")
schema_hash = snap("select md5(string_agg(table_name||'.'||column_name||':'||data_type||':'||is_nullable, ',' order by table_name, column_name)) "
                   "from information_schema.columns where table_schema='public'")
server_version = psql("show server_version")
database_bytes = int(snap("select pg_database_size(current_database())"))
marker_now = psql("select shobj_description(oid,'pg_database') from pg_database where datname='medusa_staging'", "postgres")

# 3. Postgres dump (custom format, no owner/privileges so a new target can restore it) at the exported snapshot.
dump = OUT / "postgres-medusa_staging.dump"
with dump.open("wb") as f:
    r = subprocess.run(["docker", "exec", f"{P}-postgres-1", "pg_dump", "-U", "postgres", "-Fc", "--no-owner", "--no-privileges",
                        f"--snapshot={snapshot_id}", "medusa_staging"], stdout=f, stderr=subprocess.PIPE)
snap("commit")
session.stdin.close()
session.wait(timeout=10)
if r.returncode != 0:
    fail("pg_dump failed: " + r.stderr.decode()[:200])
lst = subprocess.run(["docker", "exec", "-i", f"{P}-postgres-1", "pg_restore", "--list"], stdin=dump.open("rb"), capture_output=True, text=True)
if lst.returncode != 0:
    fail("pg_restore --list failed on the fresh dump")
toc_entries = len([l for l in lst.stdout.splitlines() if l and not l.startswith(";")])

# 4. Qdrant snapshots via a helper container on the internal network (ai-service image has python + httpx).
ai_image = env("PL10_AI_IMAGE") or "pl10s1/ai-service:staging"
helper = ROOT / "infra/staging/qdrant_snapshot.py"
q = json.loads(run("docker", "run", "--rm", "--network", f"{P}_internal", "-v", f"{OUT}:/out", "-v", f"{helper}:/qdrant_snapshot.py:ro",
                   "--entrypoint", "python", ai_image, "/qdrant_snapshot.py", "/out"))

# 5. Versions: source revision, images, compose file (no env contents).
git_head = run("git", "-C", str(ROOT), "rev-parse", "HEAD").strip()
status = run("git", "-C", str(ROOT), "status", "--porcelain")
image_ids = {name: run("docker", "image", "inspect", "-f", "{{.Id}}", ref).strip() for name, ref in
             {"backend": env("PL10_BACKEND_IMAGE") or "pl10s1/backend:staging", "aiService": ai_image}.items()}
manifest = {
    "manifestVersion": 1,
    "createdAtUtc": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
    "sourceProject": P,
    "dbMarker": marker_now,
    "postgres": {"serverVersion": server_version, "databaseBytes": database_bytes, "dump": {"file": dump.name, "sha256": sha256(dump), "bytes": dump.stat().st_size, "tocEntries": toc_entries},
                 "migrations": migrations, "schemaHash": schema_hash, "tables": tables},
    "qdrant": q,
    "redis": "not backed up: admission counters only",
    "versions": {"gitHead": git_head, "worktreeStatusSha256": hashlib.sha256(status.encode()).hexdigest(), "dirtyFiles": len(status.splitlines()),
                 "imageIds": image_ids, "composeSha256": sha256(ROOT / "infra/staging/compose.yaml")},
    "limits": ["same host and Docker volumes: not disaster recovery", "not encrypted at rest", "no point-in-time recovery"],
    "durationSeconds": round(time.time() - started, 1),
}
(OUT / "manifest.json").write_text(json.dumps(manifest, indent=2, sort_keys=True) + "\n")
files = sorted(p for p in OUT.iterdir() if p.is_file() and p.name != "SHA256SUMS")
(OUT / "SHA256SUMS").write_text("".join(f"{sha256(p)}  {p.name}\n" for p in files))
for p in OUT.iterdir():
    p.chmod(0o600)
print(json.dumps({"backupDir": str(OUT), "files": [p.name for p in files], "tables": {k: v["rows"] for k, v in tables.items()},
                  "qdrantCollections": {k: v["pointsCount"] for k, v in q["collections"].items()}, "seconds": manifest["durationSeconds"]}, indent=2))
