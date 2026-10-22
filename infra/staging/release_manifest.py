#!/usr/bin/env python3
"""Write a release manifest (known-good or candidate). No secrets, no env contents.
Usage: release_manifest.py <out.json> <name> <purpose> <backend-image> <ai-image> <backend-src-dir> [name=additive|breaking ...]
The compatibility annotations classify synthetic/real migrations that are NOT in the previous release; they are operator input."""
import hashlib, json, subprocess, sys, time
from pathlib import Path

out, name, purpose, backend, ai, src = Path(sys.argv[1]), sys.argv[2], sys.argv[3], sys.argv[4], sys.argv[5], Path(sys.argv[6])
compat = dict(a.split("=", 1) for a in sys.argv[7:])
ROOT = Path(__file__).resolve().parents[2]


def run(*a):
    r = subprocess.run(a, capture_output=True, text=True)
    if r.returncode:
        sys.exit(f"{a[0]} failed: {r.stderr[:200]}")
    return r.stdout.strip()


def tree_sha(path: Path):
    h = hashlib.sha256()
    for p in sorted(path.rglob("*")):
        if p.is_file() and not any(part in {"node_modules", ".medusa", ".cache", "__pycache__"} for part in p.parts):
            h.update(str(p.relative_to(path)).encode()); h.update(p.read_bytes())
    return h.hexdigest()


mig_listing = run("docker", "run", "--rm", "--entrypoint", "sh", backend, "-c", "ls /app/src/modules/*/migrations | grep -E '^Migration.*js$' | sort").split()
manifest = {
    "manifestVersion": 1, "name": name, "purpose": purpose, "createdAtUtc": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
    "images": {"backend": {"ref": backend, "id": run("docker", "image", "inspect", "-f", "{{.Id}}", backend)},
               "aiService": {"ref": ai, "id": run("docker", "image", "inspect", "-f", "{{.Id}}", ai)}},
    "source": {"gitHead": run("git", "-C", str(ROOT), "rev-parse", "HEAD"), "backendSrcSha256": tree_sha(src / "src"), "backendPackageSha256": hashlib.sha256((src / "package.json").read_bytes()).hexdigest(),
               "note": "working tree is not committed; the tree hash identifies the exact source built into the image"},
    "customModuleMigrations": [m.removesuffix(".js") for m in mig_listing],
    "migrationCompatibility": compat,
    "composeSha256": hashlib.sha256((ROOT / "infra/staging/compose.yaml").read_bytes()).hexdigest(),
    "limits": ["custom-module migrations only; core Medusa migrations are unchanged between releases built from the same lockfile",
               "compatibility annotations are operator input and must be confirmed empirically"],
}
out.write_text(json.dumps(manifest, indent=2, sort_keys=True) + "\n")
print(json.dumps({"name": name, "customModuleMigrations": manifest["customModuleMigrations"], "compat": compat}))
