#!/usr/bin/env python3
"""Restore a backup made by backup.py into a NEW, empty, owned staging stack (data services must be up, app not required).
Usage: restore.py <backup-dir> <target-project> <target-env-file>. Refuses before writing anything unless the backup verifies,
the target is a different owned project with an empty database and no Qdrant collections, and server versions match."""
import hashlib, json, re, subprocess, sys, time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


NO_DISK_PREFLIGHT = "--no-disk-preflight" in sys.argv  # drills only: proves the single-transaction rollback on ENOSPC
sys.argv = [a for a in sys.argv if a != "--no-disk-preflight"]
BK, T, ENVF = Path(sys.argv[1]), sys.argv[2], Path(sys.argv[3])


def refuse(msg):
    sys.exit("restore refused: " + msg)


def dirty(msg):
    sys.exit(f"restore FAILED after writing started: {msg}. Target {T} is dirty: run infra/staging/reset-target.py {T} <env-file> --yes before retrying")


def run(*args, stdin=None):
    r = subprocess.run(args, capture_output=True, text=True, stdin=stdin)
    return r.returncode, r.stdout.strip(), r.stderr.strip()


def env(key):
    m = re.search(rf"^{key}=(.*)$", ENVF.read_text(), re.M)
    return m.group(1).strip() if m else ""


def tpsql(sql, db="medusa_staging"):
    rc, out, err = run("docker", "exec", f"{T}-postgres-1", "psql", "-U", "postgres", "-d", db, "-At", "-v", "ON_ERROR_STOP=1", "-c", sql)
    if rc:
        sys.exit("target psql failed: " + err[:200])
    return out


def sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


# G1: backup integrity
if not (BK / "manifest.json").exists() or not (BK / "SHA256SUMS").exists():
    refuse("backup directory incomplete")
for line in (BK / "SHA256SUMS").read_text().splitlines():
    digest, name = line.split("  ", 1)
    if not (BK / name).exists() or sha256(BK / name) != digest:
        refuse(f"checksum mismatch for {name}")
manifest = json.loads((BK / "manifest.json").read_text())
if manifest.get("manifestVersion") != 1:
    refuse("unsupported manifest version")
listed = {line.split("  ", 1)[1] for line in (BK / "SHA256SUMS").read_text().splitlines() if "  " in line}
referenced = [manifest["postgres"]["dump"]["file"]] + [c["file"] for c in manifest["qdrant"]["collections"].values()]
for name in referenced:
    if name not in listed or not (BK / name).is_file():
        refuse(f"manifest references {name}, which is missing or not covered by SHA256SUMS")
for name, meta in manifest["qdrant"]["collections"].items():
    if sha256(BK / meta["file"]) != meta["sha256"]:
        refuse(f"snapshot {meta['file']} does not match the manifest")
dump = BK / manifest["postgres"]["dump"]["file"]
if sha256(dump) != manifest["postgres"]["dump"]["sha256"]:
    refuse("dump does not match manifest")

# G2/G3: target identity
if T == manifest["sourceProject"]:
    refuse("target is the source project")
rc, owner, _ = run("docker", "inspect", "-f", '{{index .Config.Labels "ai.owner"}}', f"{T}-postgres-1")
if rc or owner != T:
    refuse("target postgres is not owned by the target project")
rc, qowner, _ = run("docker", "inspect", "-f", '{{index .Config.Labels "ai.owner"}}', f"{T}-qdrant-1")
if rc or qowner != T:
    refuse("target qdrant is not owned by the target project")

# G4: empty target database, marker absent or already ours
tables = int(tpsql("select count(*) from information_schema.tables where table_schema='public'"))
marker = tpsql("select coalesce(shobj_description(oid,'pg_database'),'') from pg_database where datname='medusa_staging'", "postgres")
if tables:
    hint = " (a previous restore was interrupted)" if marker.endswith(":restoring") else ""
    refuse(f"target database is not empty ({tables} tables){hint}; reset the owned target first with reset-target.py")
if marker not in ("", f"pl10:{T}", f"pl10:{T}:restoring"):
    refuse("target database marker belongs to another namespace")

# G5/G6: Qdrant empty for the backed-up names, versions match
ai_image = env("PL10_AI_IMAGE") or "pl10s1/ai-service:staging"
probe = ("import httpx,json;c=httpx.Client(base_url='http://qdrant:6333',timeout=20);"
         "print(json.dumps({'v':c.get('/').json()['version'],'c':[x['name'] for x in c.get('/collections').json()['result']['collections']]}))")
rc, out, err = run("docker", "run", "--rm", "--network", f"{T}_internal", "--entrypoint", "python", ai_image, "-c", probe)
if rc:
    refuse("cannot reach target qdrant")
q = json.loads(out)
existing = set(q["c"]) & set(manifest["qdrant"]["collections"])
if existing:
    refuse(f"target qdrant already has collections {sorted(existing)}")
if q["v"] != manifest["qdrant"]["qdrantVersion"]:
    refuse("qdrant version differs from the backup")
pgmajor = tpsql("show server_version").split(".")[0]
if pgmajor != manifest["postgres"]["serverVersion"].split(".")[0]:
    refuse("postgres major version differs from the backup")

# G7: free space on the target volumes (restored size grows over the dump; need headroom)
def free_bytes(container, path):
    rc, out, _ = run("docker", "exec", container, "df", "-Pk", path)
    return int(out.splitlines()[-1].split()[3]) * 1024 if rc == 0 and out else None


db_bytes = manifest["postgres"].get("databaseBytes") or manifest["postgres"]["dump"]["bytes"] * 10
need_pg = int(db_bytes * 1.25) + 32 * 1024 * 1024
need_q = sum(c["bytes"] for c in manifest["qdrant"]["collections"].values()) * 3 + 16 * 1024 * 1024
have_pg, have_q = free_bytes(f"{T}-postgres-1", "/var/lib/postgresql/data"), free_bytes(f"{T}-qdrant-1", "/qdrant/storage")
if not NO_DISK_PREFLIGHT and ((have_pg is not None and have_pg < need_pg) or (have_q is not None and have_q < need_q)):
    refuse(f"not enough free space on the target (postgres has {have_pg} bytes, needs about {need_pg}; qdrant has {have_q}, needs about {need_q})")

# Restore: single transaction, stop on first error
started = time.time()
tpsql(f"COMMENT ON DATABASE medusa_staging IS 'pl10:{T}:restoring'", "postgres")
with dump.open("rb") as f:
    rc, out, err = run("docker", "exec", "-i", f"{T}-postgres-1", "pg_restore", "-U", "postgres", "-d", "medusa_staging", "-1", "--exit-on-error", "--no-owner", stdin=f)
if rc:
    tpsql(f"COMMENT ON DATABASE medusa_staging IS NULL", "postgres")
    lines = err.splitlines()
    first = next((l for l in lines if "error" in l.lower()), lines[-1] if lines else "")
    sys.exit("pg_restore failed (single transaction, target database left empty): " + first[:200])
tpsql(f"COMMENT ON DATABASE medusa_staging IS 'pl10:{T}'", "postgres")

helper = ROOT / "infra/staging/qdrant_restore.py"
rc, out, err = run("docker", "run", "--rm", "--network", f"{T}_internal", "-v", f"{BK}:/in:ro", "-v", f"{helper}:/qdrant_restore.py:ro",
                   "--entrypoint", "python", ai_image, "/qdrant_restore.py", "/in")
if rc:
    names = list(manifest["qdrant"]["collections"])
    run("docker", "run", "--rm", "--network", f"{T}_internal", "-v", f"{BK}:/in:ro", "-v", f"{helper}:/qdrant_restore.py:ro",
        "--entrypoint", "python", ai_image, "/qdrant_restore.py", "/in", "--delete", *names)
    dirty("qdrant restore failed, partial collections removed but the postgres part is already restored (" + ((out or err).strip().splitlines() or [""])[-1][:160] + ")")
try:
    qres = json.loads(out)
except ValueError:
    dirty("qdrant helper returned no result")
report = {"restoredAtUtc": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()), "backupCreatedAtUtc": manifest["createdAtUtc"],
          "sourceProject": manifest["sourceProject"], "targetProject": T, "postgresSeconds": round(time.time() - started, 1), "qdrant": qres}
(BK / f"restore-report-{T}.json").write_text(json.dumps(report, indent=2) + "\n")
print(json.dumps(report, indent=2))
