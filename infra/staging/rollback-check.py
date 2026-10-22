#!/usr/bin/env python3
"""Decide whether the known-good release may run on the CURRENT database schema.
Usage: rollback-check.py <compose-project> <known-good-backup-manifest.json> <candidate-release-manifest.json>
Baseline = the migration list recorded in the last known-good backup. Migrations applied since then must all be classified
'additive' by the candidate manifest; anything breaking or unclassified means: do not run known-good here, restore the backup into a new database."""
import json, subprocess, sys

project, backup, cand = sys.argv[1], json.load(open(sys.argv[2])), json.load(open(sys.argv[3]))
r = subprocess.run(["docker", "exec", f"{project}-postgres-1", "psql", "-U", "postgres", "-d", "medusa_staging", "-At", "-c", "select name from mikro_orm_migrations order by name"],
                   capture_output=True, text=True)
if r.returncode:
    sys.exit("cannot read migrations: " + r.stderr[:200])
current = {line.strip() for line in r.stdout.splitlines() if line.strip()}
unknown = sorted(current - set(backup["postgres"]["migrations"]))
classes = {m: cand["migrationCompatibility"].get(m, "unclassified") for m in unknown}
blocking = {m: c for m, c in classes.items() if c != "additive"}
decision = "known-good-may-run-verify-empirically" if not blocking else "restore-backup-into-new-database-then-run-known-good"
print(json.dumps({"migrationsSinceKnownGoodBackup": classes, "decision": decision}, indent=2))
sys.exit(0 if not blocking else 3)
