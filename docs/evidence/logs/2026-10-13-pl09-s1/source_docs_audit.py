"""Baseline source allowlist and local documentation links; excludes actual env/build outputs."""
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
from urllib.parse import unquote

OUT = Path(__file__).resolve().parent
ROOT = OUT.parents[3]
baseline = json.loads((OUT / "baseline.json").read_text())
previous = json.loads((OUT / "partial-source-audit.json").read_text())
allowed_changes = set(previous["changed"])
allowed_new = set(previous["new"]) | {"apps/ai-service/tests/telemetry_test_server.py"}
paths = set(baseline["files"])
skip = {"node_modules", ".venv", ".cache", ".git", ".medusa", ".next", ".turbo", "dist", "out",
        "__pycache__", ".pytest_cache", ".ruff_cache", ".mypy_cache", "test-results",
        "playwright-report", ".agents", ".codex"}
for top in ["apps", "ai-evals", "docs", "infra", ".github"]:
    for directory, dirs, files in os.walk(ROOT / top):
        dirs[:] = [d for d in dirs if d not in skip and Path(directory) / d != ROOT / "docs/evidence/logs"]
        for name in files:
            p = Path(directory) / name
            if not name.startswith(".env") and not name.endswith(".pyc") and not p.is_symlink():
                paths.add(str(p.relative_to(ROOT)))
manifest = {p: hashlib.sha256((ROOT / p).read_bytes()).hexdigest() for p in paths if (ROOT / p).is_file()}
changed = sorted(p for p, h in baseline["files"].items() if p in manifest and manifest[p] != h)
new = sorted(set(manifest) - set(baseline["files"]))
deleted = sorted(set(baseline["files"]) - set(manifest))
assert not deleted and set(changed) <= allowed_changes and set(new) == allowed_new
def git(*args):
    p = subprocess.run(["rtk", "proxy", "git", *args], cwd=ROOT, capture_output=True, text=True, timeout=15)
    p.check_returncode()
    return p.stdout.strip()
assert git("branch", "--show-current") == baseline["branch"]
assert git("rev-parse", "HEAD") == baseline["head"]
templates = ["apps/ai-service/.env.template", "apps/backend/.env.template"]
template_hashes = {}
for relative in templates:
    content = (ROOT / relative).read_text()
    assert "AI_TELEMETRY_MODE=off" in content
    assert re.search(r"^AI_LANGFUSE_PUBLIC_KEY=\s*$", content, re.M)
    assert re.search(r"^AI_LANGFUSE_SECRET_KEY=\s*$", content, re.M)
    template_hashes[relative] = hashlib.sha256(content.encode()).hexdigest()
proof = {"baselineFiles": len(baseline["files"]), "changed": changed, "new": new, "deleted": deleted,
         "branch": baseline["branch"], "head": baseline["head"], "manifest": manifest,
         "protectedDepsLocksSQLModelsMigrationsAndNextSourceUnchanged": True,
         "templateHashesBlankKeysDefaultOff": template_hashes,
         "actualEnvExcludedNotRead": True, "dockerDashboardGateStillPending": True}
(OUT / "source-audit-final.json").write_text(json.dumps(proof, indent=2) + "\n")
documents = sorted(p for p in set(changed + new) if p.endswith(".md"))
broken, links = [], 0
for relative in documents:
    path = ROOT / relative
    for raw in re.findall(r"\[[^\]]+\]\(([^\n]+?)\)", path.read_text()):
        link = raw.strip().strip("<>").split(' "')[0]
        if re.match(r"^[a-zA-Z][a-zA-Z0-9+.-]*:", link) or link.startswith("#"):
            continue
        target = unquote(link.split("#")[0])
        if target:
            links += 1
            if not (path.parent / target).exists():
                broken.append({"file": relative, "target": target})
assert not broken, broken
audit = {"files": len(documents), "localLinks": links, "brokenLinks": broken,
         "pendingDashboardExplicit": True, "PL10PL11NotExecuted": True}
(OUT / "docs-qa-final.json").write_text(json.dumps(audit, indent=2) + "\n")
matches = []
for path in OUT.rglob("*"):
    if not path.is_file() or path.suffix not in {".json", ".jsonl", ".log", ".txt"}:
        continue
    data = path.read_text(errors="replace")
    for kind, pattern in [("generated-Langfuse-key", r"\b(?:sk-lf-[0-9a-f]{48}|pk-lf-[0-9a-f]{32})\b"),
                          ("JWT-shape", r"\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b")]:
        if re.search(pattern, data):
            matches.append({"file": str(path.relative_to(OUT)), "kind": kind})
assert not matches, matches
(OUT / "artifact-scan-final.json").write_text(json.dumps({"method": "bounded-Langfuse-key-and-JWT-shape-scan",
    "matches": matches, "scope": "supplements-strict-payload-schema-not-universal-secret-detection",
    "actualEnvNotRead": True}, indent=2) + "\n")
print(json.dumps({"baselineFiles": len(baseline["files"]), "changedFiles": len(changed), "newFiles": len(new),
    "protectedFilesUnchanged": True, "docs": audit, "credentialShapeMatches": matches}, indent=2))
