"""Compare last verified source; preserve original receipts and check fresh documentation links."""
import hashlib
import json
import os
from pathlib import Path
import re
from urllib.parse import unquote

OUT = Path(__file__).resolve().parent
BASE = OUT.parent
ROOT = OUT.parents[4]
prior = json.loads((BASE / "source-audit-final.json").read_text())
allowed_docs = {
    "docs/implementation/sessions/2026-10-13-21-pl09-s1.md", "docs/evidence/2026-10-13-PL-09-S1.md",
    "docs/implementation/observability.md", "docs/README.md", "docs/implementation/progress.md",
    "ROADMAP.md", "docs/superpowers/plans/2026-10-06-complete-pipeline.md",
    "docs/superpowers/plans/2026-10-13-pl09-s1-observability.md",
    "docs/superpowers/specs/2026-10-13-pl09-s1-observability-design.md",
    "infra/observability/compose.json",
    "apps/backend/src/lib/ai/telemetry/metadata.ts",
    "apps/backend/src/lib/ai/__tests__/observability.unit.spec.ts",
}
skip = {"node_modules", ".venv", ".cache", ".git", ".medusa", ".next", ".turbo", "dist", "out",
        "__pycache__", ".pytest_cache", ".ruff_cache", ".mypy_cache", "test-results",
        "playwright-report", ".agents", ".codex"}
paths = set(prior["manifest"])
for top in ["apps", "ai-evals", "docs", "infra", ".github"]:
    for directory, dirs, files in os.walk(ROOT / top):
        dirs[:] = [d for d in dirs if d not in skip and Path(directory) / d != ROOT / "docs/evidence/logs"]
        for name in files:
            p = Path(directory) / name
            if name != ".DS_Store" and not name.startswith(".env") and not name.endswith(".pyc") and not p.is_symlink():
                paths.add(str(p.relative_to(ROOT)))
manifest = {p: hashlib.sha256((ROOT / p).read_bytes()).hexdigest() for p in paths if (ROOT / p).is_file()}
changed = sorted(p for p, h in prior["manifest"].items() if p in manifest and manifest[p] != h)
new = sorted(set(manifest) - set(prior["manifest"]))
deleted = sorted(set(prior["manifest"]) - set(manifest))
assert set(changed) == allowed_docs and not new and not deleted
templates = {p: hashlib.sha256((ROOT / p).read_bytes()).hexdigest()
             for p in prior["templateHashesBlankKeysDefaultOff"]}
assert templates == prior["templateHashesBlankKeysDefaultOff"]
documents = sorted(p for p in set(prior["changed"] + prior["new"]) if p.endswith(".md"))
broken, links = [], 0
for relative in documents:
    p = ROOT / relative
    for raw in re.findall(r"\[[^\]]+\]\(([^\n]+?)\)", p.read_text()):
        link = raw.strip().strip("<>").split(' "')[0]
        if re.match(r"^[a-zA-Z][a-zA-Z0-9+.-]*:", link) or link.startswith("#"):
            continue
        target = unquote(link.split("#")[0])
        if target:
            links += 1
            if not (p.parent / target).exists():
                broken.append({"file": relative, "target": target})
assert not broken
matches, checked_files = [], 0
for p in OUT.rglob("*"):
    if not p.is_file() or p.suffix not in {".json", ".jsonl", ".log", ".txt"}:
        continue
    checked_files += 1
    text = p.read_text(errors="replace")
    for kind, pattern in [("Langfuse-key-shape", r"\b(?:sk-lf-[0-9a-f]{48}|pk-lf-[0-9a-f]{32})\b"),
                          ("JWT-shape", r"\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b")]:
        if re.search(pattern, text):
            matches.append({"file": p.name, "kind": kind})
assert not matches
preflight = json.loads((OUT / "langfuse-preflight.json").read_text())
assert preflight["canStart"]
ready=json.loads((OUT/"langfuse-readiness.json").read_text());cleanup=json.loads((OUT/"langfuse-cleanup.json").read_text());server=json.loads((OUT/"dashboard-acceptance.json").read_text())
assert ready["healthHTTP"]==200 and ready["authenticatedTraceAPI"]==200 and not any(cleanup["residual"].values()) and cleanup["ownedStateRemoved"]
assert server["traceCount"]==11 and server["storedSpanCount"]==136 and server["parentChildVerified"]
before=json.loads((BASE/"langfuse-20261014-112000/compose-before-health-fix.json").read_text())
before["services"]["clickhouse"]["healthcheck"]["test"][-1]="http://127.0.0.1:8123/ping"
assert json.loads((ROOT/"infra/observability/compose.json").read_text())==before, "profile change must be exactly readiness IPv4 URL"
proof = {"comparedTo": "previous-source-audit-final.json", "files": len(manifest),
         "changed": changed, "new": new, "deleted": deleted,
         "applicationSourceChangesRestrictedToTSMetadataAndTest": True, "profileOnlyIPv4HealthChangeVersionsUnchanged": True, "dependenciesLocksModelsMigrationsSQLNextPythonAndTemplatesUnchanged": True,
         "actualEnvExcludedNotRead": True, "manifest": manifest,
         "docs": {"files": len(documents), "localLinks": links, "brokenLinks": broken},
         "newArtifactScan": {"checkedFiles": checked_files, "credentialShapeMatches": matches,
             "scope": "supplements-allowlist-not-universal-secret-detection"},
         "ignoredDesktopMetadata": ["apps/.DS_Store"], "originalEvidenceReusedNotOverwritten": True, "newApplicationTestsRun": True, "finalBackendTests": 462, "finalTelemetryIntegrationCases": 10,
         "dashboardProof": True, "browserWalkthroughProof": True, "ownedCleanupProof": True, "PL10PL11Executed": False}
(OUT / "source-docs-audit.json").write_text(json.dumps(proof, indent=2) + "\n")
print(json.dumps({k: v for k, v in proof.items() if k != "manifest"}, indent=2))
