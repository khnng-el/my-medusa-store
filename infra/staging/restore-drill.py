#!/usr/bin/env python3
"""Fault drills for backup/restore on throwaway owned targets (never touches a running stack).
Usage: restore-drill.py <backup-dir> <work-dir> <ai-image> <backend-image> <scenario>...
Scenarios: truncated-nosum truncated corrupt missing-snapshot missing-snapshot-listed killed-server killed-client disk version backup-faults"""
import json, os, shutil, signal, subprocess, sys, time
from pathlib import Path

BK, WORK, AI, BACKEND = Path(sys.argv[1]), Path(sys.argv[2]), sys.argv[3], sys.argv[4]
scenarios = sys.argv[5:]
HERE = Path(__file__).parent
WORK.mkdir(parents=True, exist_ok=True, mode=0o700)
ENVF = WORK / "drill.env"
ENVF.write_text(f"PL10_AI_IMAGE={AI}\nPL10_BACKEND_IMAGE={BACKEND}\n")
stamp = time.strftime("%H%M%S")
results = {}
created = []


def sh(*a, **kw):
    r = subprocess.run(a, capture_output=True, text=True, **kw)
    return r.returncode, r.stdout.strip(), r.stderr.strip()


def target(name, *extra):
    p = f"pl10s2drl{name}{stamp}"
    sh("python3", str(HERE / "drill-target.py"), "destroy", p)
    created.append(p)
    rc, out, err = sh("python3", str(HERE / "drill-target.py"), "create", p, *extra)
    if rc:
        sys.exit("target create failed: " + err)
    return p


def tstate(p):
    tables = sh("docker", "exec", f"{p}-postgres-1", "psql", "-U", "postgres", "-d", "medusa_staging", "-At", "-c",
                "select count(*) from information_schema.tables where table_schema='public'")[1]
    marker = sh("docker", "exec", f"{p}-postgres-1", "psql", "-U", "postgres", "-d", "postgres", "-At", "-c",
                "select coalesce(shobj_description(oid,'pg_database'),'') from pg_database where datname='medusa_staging'")[1]
    qc = sh("docker", "run", "--rm", "--network", f"{p}_internal", "--entrypoint", "python", AI, "-c",
            "import httpx;print(','.join(x['name'] for x in httpx.get('http://qdrant:6333/collections',timeout=10).json()['result']['collections']))")[1]
    return {"tables": tables, "marker": marker or "(none)", "qdrantCollections": qc or "(none)"}


def restore(p, backup, *flags):
    rc, out, err = sh("python3", str(HERE / "restore.py"), str(backup), p, str(ENVF), *flags)
    last = (err or out).splitlines()[-1] if (err or out) else ""
    return {"exit": rc, "message": last[:200]}


def copy_backup(name):
    dst = WORK / name
    if dst.exists():
        shutil.rmtree(dst)
    shutil.copytree(BK, dst)
    return dst


def resum(dst):
    """Make the copy look internally consistent after tampering: refresh SHA256SUMS and the manifest's dump/snapshot hashes."""
    import hashlib
    m = json.loads((dst / "manifest.json").read_text())
    h = lambda f: hashlib.sha256((dst / f).read_bytes()).hexdigest()
    m["postgres"]["dump"]["sha256"] = h(m["postgres"]["dump"]["file"])
    (dst / "manifest.json").write_text(json.dumps(m, indent=2, sort_keys=True))
    names = [p.name for p in sorted(dst.iterdir()) if p.is_file() and p.name not in ("SHA256SUMS",) and not p.name.startswith("restore-report")]
    (dst / "SHA256SUMS").write_text("".join(f"{h(n)}  {n}\n" for n in names))


def pg_restore_running(p):
    return sh("docker", "exec", f"{p}-postgres-1", "psql", "-U", "postgres", "-d", "postgres", "-At", "-c",
              "select count(*) from pg_stat_activity where application_name='pg_restore'")[1] not in ("", "0")


for sc in scenarios:
    if sc == "truncated-nosum":
        d = copy_backup("trunc-nosum"); f = d / "postgres-medusa_staging.dump"; f.write_bytes(f.read_bytes()[: f.stat().st_size // 2])
        p = target("a"); results[sc] = {"restore": restore(p, d), "target": tstate(p)}
    elif sc in ("truncated", "corrupt"):
        d = copy_backup(sc); f = d / "postgres-medusa_staging.dump"; b = bytearray(f.read_bytes())
        if sc == "truncated":
            b = b[: len(b) // 2]
        else:
            for i in range(len(b) // 2, len(b) // 2 + 4096):
                b[i] ^= 0xFF
        f.write_bytes(bytes(b)); resum(d)
        p = target("b"); results[sc] = {"restore": restore(p, d), "target": tstate(p)}
    elif sc in ("missing-snapshot", "missing-snapshot-listed"):
        d = copy_backup(sc); snap = next(d.glob("qdrant-*.snapshot")); snap.unlink()
        if sc == "missing-snapshot":
            resum(d)  # sums regenerated without the file: integrity passes, the manifest still lists the collection
        p = target("c"); results[sc] = {"restore": restore(p, d), "target": tstate(p)}
    elif sc == "killed-server":
        p = target("d"); sh("docker", "update", "--cpus", "0.1", f"{p}-postgres-1")
        proc = subprocess.Popen(["python3", str(HERE / "restore.py"), str(BK), p, str(ENVF)], stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
        seen = False
        for _ in range(200):
            if pg_restore_running(p):
                seen = True; time.sleep(1.0); break
            time.sleep(0.1)
        sh("docker", "pause", f"{p}-postgres-1"); sh("docker", "kill", f"{p}-postgres-1")
        out, err = proc.communicate(timeout=120)
        sh("docker", "start", f"{p}-postgres-1"); time.sleep(8)
        sh("docker", "update", "--cpus", "0", f"{p}-postgres-1")
        mid = tstate(p)
        retry = restore(p, BK)
        results[sc] = {"sawRestoreInFlight": seen, "clientExit": proc.returncode, "clientMessage": (err or out).strip().splitlines()[-1][:160] if (err or out).strip() else "",
                       "stateAfterCrash": mid, "retry": retry, "stateAfterRetry": tstate(p)}
    elif sc == "killed-client":
        p = target("e"); sh("docker", "update", "--cpus", "0.1", f"{p}-postgres-1")
        proc = subprocess.Popen(["python3", str(HERE / "restore.py"), str(BK), p, str(ENVF)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        seen = False
        for _ in range(200):
            if pg_restore_running(p):
                seen = True; break
            time.sleep(0.1)
        proc.send_signal(signal.SIGKILL); proc.wait()
        time.sleep(25)
        sh("docker", "update", "--cpus", "0", f"{p}-postgres-1")
        mid = tstate(p)
        retry = restore(p, BK)
        rc, out, err = sh("python3", str(HERE / "reset-target.py"), p, str(ENVF))
        no_yes = {"exit": rc, "message": (err or out)[:120]}
        rc, out, err = sh("python3", str(HERE / "reset-target.py"), p, str(ENVF), "--yes")
        reset = {"exit": rc, "result": out or err[:120], "stateAfterReset": tstate(p)}
        rc, out, err = sh("python3", str(HERE / "reset-target.py"), f"{p}x", str(ENVF), "--yes")
        wrong = {"exit": rc, "message": (err or out)[:120]}
        results[sc] = {"sawRestoreInFlight": seen, "stateAfterClientKill": mid, "retryWithoutReset": retry, "resetWithoutYes": no_yes,
                       "resetOtherProject": wrong, "reset": reset, "retryAfterReset": restore(p, BK), "stateAfterRetry": tstate(p)}
    elif sc == "disk":
        p = target("f", "--pg-tmpfs-mb", "48")
        results[sc] = {"targetFree": sh("docker", "exec", f"{p}-postgres-1", "df", "-k", "/var/lib/postgresql/data")[1].splitlines()[-1],
                       "restore": restore(p, BK), "target": tstate(p)}
        p2 = p
        results[sc]["bypassPreflight"] = restore(p, BK, "--no-disk-preflight"); results[sc]["targetAfterBypass"] = tstate(p)
    elif sc == "version":
        p = target("g", "--pg-image", "postgres:16-alpine"); results[sc + "-postgres16"] = {"restore": restore(p, BK), "target": tstate(p)}
        p = target("h", "--qdrant-image", "qdrant/qdrant:latest"); results[sc + "-qdrant-latest"] = {"restore": restore(p, BK), "target": tstate(p)}
    elif sc == "backup-faults":
        a = target("s")
        restore(a, BK)  # a drill "source" that holds the known-good state
        res = {"sourceReady": tstate(a)}
        out = WORK / "bk-fault"
        def backup(*extra):
            return sh("python3", str(HERE / "backup.py"), a, str(ENVF), str(out))
        # 1 qdrant down during backup
        shutil.rmtree(out, ignore_errors=True); sh("docker", "stop", f"{a}-qdrant-1")
        rc, o, e = backup(); res["qdrantDown"] = {"exit": rc, "message": (e or o).splitlines()[-1][:180] if (e or o) else "", "outputDirExists": out.exists()}
        sh("docker", "start", f"{a}-qdrant-1"); time.sleep(6)
        # 2 postgres down during backup
        shutil.rmtree(out, ignore_errors=True); sh("docker", "stop", f"{a}-postgres-1")
        rc, o, e = backup(); res["postgresDown"] = {"exit": rc, "message": (e or o).splitlines()[-1][:180] if (e or o) else "", "outputDirExists": out.exists()}
        sh("docker", "start", f"{a}-postgres-1"); time.sleep(8)
        # 3 backup process killed after the dump file appeared
        shutil.rmtree(out, ignore_errors=True)
        proc = subprocess.Popen(["python3", str(HERE / "backup.py"), a, str(ENVF), str(out)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        for _ in range(300):
            if (out / "postgres-medusa_staging.dump").exists():
                break
            time.sleep(0.02)
        proc.send_signal(signal.SIGKILL); proc.wait(); time.sleep(3)
        files = sorted(x.name for x in out.iterdir()) if out.exists() else []
        t = target("t")
        res["killedBackup"] = {"filesLeft": files, "restoreOfThatDir": restore(t, out), "targetAfter": tstate(t)}
        # 4 control: a healthy backup of the same drill source is complete and restores
        shutil.rmtree(out, ignore_errors=True); rc, o, e = backup()
        res["control"] = {"exit": rc, "files": sorted(x.name for x in out.iterdir()) if out.exists() else []}
        t2 = target("u"); res["control"]["restore"] = restore(t2, out); res["control"]["target"] = tstate(t2)
        results[sc] = res
for p in created:  # throwaway targets never outlive the drill
    sh("python3", str(HERE / "drill-target.py"), "destroy", p)
print(json.dumps(results, indent=2, ensure_ascii=False))
