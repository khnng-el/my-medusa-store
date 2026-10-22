#!/usr/bin/env python3
"""Verify a restored target against the backup manifest. Usage: verify-restore.py <backup-dir> <target-project> <target-env-file>.
Checks marker, migrations, schema hash, per-table row count + md5, and Qdrant point count/checksum/vector config. Exit 1 on any mismatch."""
import json, re, subprocess, sys
from pathlib import Path

BK, T, ENVF = Path(sys.argv[1]), sys.argv[2], Path(sys.argv[3])
m = json.loads((BK / "manifest.json").read_text())
report = json.loads(next(BK.glob(f"restore-report-{T}.json")).read_text())


def psql(sql, db="medusa_staging"):
    r = subprocess.run(["docker", "exec", f"{T}-postgres-1", "psql", "-U", "postgres", "-d", db, "-At", "-c", sql], capture_output=True, text=True)
    return r.stdout.strip()


results, ok = {}, True


def check(name, cond, detail=None):
    global ok
    ok &= bool(cond)
    results[name] = {"ok": bool(cond), **({"detail": detail} if detail is not None else {})}


check("marker", psql("select shobj_description(oid,'pg_database') from pg_database where datname='medusa_staging'", "postgres") == f"pl10:{T}")
check("marker_is_not_source", f"pl10:{m['sourceProject']}" != psql("select shobj_description(oid,'pg_database') from pg_database where datname='medusa_staging'", "postgres"))
check("migrations", psql("select name from mikro_orm_migrations order by name").split("\n") == m["postgres"]["migrations"], len(m["postgres"]["migrations"]))
check("schema_hash", psql("select md5(string_agg(table_name||'.'||column_name||':'||data_type||':'||is_nullable, ',' order by table_name, column_name)) "
                          "from information_schema.columns where table_schema='public'") == m["postgres"]["schemaHash"])
for t, v in m["postgres"]["tables"].items():
    c, h = psql(f"select count(*), coalesce(md5(string_agg(x::text, '|' order by x::text)), '') from {t} x").split("|")
    check(f"table:{t}", int(c) == v["rows"] and h == v["md5"], {"rows": v["rows"], "restored": int(c)})
for name, v in m["qdrant"]["collections"].items():
    r = report["qdrant"]["collections"].get(name, {})
    check(f"qdrant:{name}", r.get("pointsCount") == v["pointsCount"] and r.get("pointsChecksum") == v["pointsChecksum"] and r.get("vectors") == v["vectors"],
          {"points": v["pointsCount"], "restored": r.get("pointsCount")})
check("qdrant_version", report["qdrant"]["qdrantVersion"] == m["qdrant"]["qdrantVersion"])
print(json.dumps({"verified": ok, "checks": results}, indent=2))
sys.exit(0 if ok else 1)
