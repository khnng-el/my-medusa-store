from pathlib import Path
import json
import re
from urllib.parse import unquote


root = Path(__file__).resolve().parents[4]
out = root / "docs/evidence/logs/2026-10-09-py04-t2"
files = sorted((root / "docs").rglob("*.md")) + [root / name for name in (
    "ROADMAP.md", "ai-evals/README.md", "apps/ai-service/README.md", "apps/ai-service/AGENTS.md",
)]
broken = []
whitespace = []
links = 0
for file in files:
    fenced = False
    for number, line in enumerate(file.read_text().splitlines(), 1):
        if line.rstrip() != line:
            whitespace.append([str(file.relative_to(root)), number])
        if line.lstrip().startswith("```"):
            fenced = not fenced
            continue
        if fenced:
            continue
        for target in re.findall(r"\[[^\]]+\]\(([^)]+)\)", line):
            target = unquote(target.strip().strip("<>").split("#")[0])
            if not target or re.match(r"^[a-zA-Z][a-zA-Z0-9+.-]*:", target):
                continue
            links += 1
            path = Path(target) if target.startswith("/") else file.parent / target
            if not path.exists():
                broken.append([str(file.relative_to(root)), number, target])

code = []
for folder, suffix in (
    ("apps/ai-service/src", ".py"), ("apps/ai-service/tests", ".py"),
    ("apps/ai-service/scripts", ".py"), ("apps/backend/src/lib/ai", ".ts"),
    ("apps/backend/integration-tests/ai-pipeline", ".ts"),
):
    code.extend((root / folder).rglob("*" + suffix))
code.extend((root / "apps/backend/src/workflows").glob("ai-*.ts"))
code.extend((root / "apps/backend/src/api/internal/ai").rglob("*.ts"))
for file in code:
    for number, line in enumerate(file.read_text().splitlines(), 1):
        if line.rstrip() != line:
            whitespace.append([str(file.relative_to(root)), number])

ledger = json.loads((out / "check-results.json").read_text())
required = ["ruff-final", "mypy-final", "medusa-lint-final", "python-unit-final", "ts-types-final",
    "ts-unit-final", "native-db-release", "storage-regression-source", "t23-service-release",
    "py02-service-regression", "py03-s1-service-regression", "storage-regression-wheel", "native-db-wheel",
    "package-final", "package-source-audit-final", "db-resource-audit"]
latest = {item["label"]: item["exitCode"] for item in ledger}
assert all(latest.get(label) == 0 for label in required), "Missing successful final command"
assert "341 passed" in (out / "python-unit-final.log").read_text()
for file, count in (("ts-unit-final.log", 410), ("t23-service-release.log", 20),
                    ("py02-service-regression.log", 10), ("py03-s1-service-regression.log", 8)):
    assert re.search(r"Tests:\s+" + str(count) + r" passed, " + str(count) + r" total", (out / file).read_text())
assert "45 source files" in (out / "mypy-final.log").read_text()
for file, count in (("storage-regression-source.log", 21), ("storage-regression-wheel.log", 21),
                    ("native-db-release.log", 5), ("native-db-wheel.log", 5)):
    assert len(re.findall(r"^PASS ", (out / file).read_text(), re.M)) == count

source = json.loads((out / "source-audit.json").read_text())
resource = json.loads((out / "db-resource-audit.json").read_text())
assert source["baselineFiles"] == 224 and len(source["changedBaseline"]) == 23
assert source["packagedSourcesMatched"] == 48 and source["serviceRuntimeMatchesRelease"]
assert not source["missing"] and source["rootBackendPythonDependenciesAndLockfilesUnchanged"]
assert source["existingMedusaModelsMigrationsAndSql001Unchanged"]
assert not resource["residualOwnedDatabases"] and not resource["aliveTestProcesses"]
assert not resource["readOnlySameDayTestNamespace"] and not any(resource["catalogCounts"].values())
assert len(resource["ownedCheckpointDatabases"]) == 14 and len(resource["ownedMedusaDatabases"]) == 8
assert len(resource["ownedTemplateDatabases"]) == 8 and len(resource["ownedPidsAudited"]) == 38

active = ["docs/README.md", "ROADMAP.md", "docs/implementation/progress.md",
    "docs/implementation/python-ai-runbook.md", "apps/ai-service/README.md"]
for filename in active:
    top = "\n".join((root / filename).read_text().splitlines()[:12])
    assert "PY04-T2" in top and "T3" in top and "off" in top, filename
    assert "graph hiện stateless" not in top and "T2 Medusa authority/LangGraph resume và T3 opt-in preference pending" not in top
for filename in ("apps/backend/.env.template", "apps/ai-service/.env.template"):
    assert "AI_PYTHON_CHECKPOINT_MODE=off" in (root / filename).read_text()
progress = (root / "docs/implementation/progress.md").read_text()
assert re.search(r"\| PY04-T3 \|[^\n]+\| planned;", progress)
assert "PY04-T2 / đợt15" in progress
session = (root / "docs/implementation/sessions/2026-10-09-15-py04-t2.md").read_text()
assert "Prompt đợt tiếp — PY04-T3" in session and "chưa triển khai T3" in session

result = {"markdownFiles": len(files), "localLinks": links, "brokenLinks": broken,
    "codeFilesWhitespaceChecked": len(code), "trailingWhitespace": whitespace,
    "finalSuccessfulCommandsReviewed": required, "countsMatchRawLogs": True,
    "defaultCheckpointOffAndT3Planned": True, "currentStatusPagesReviewed": active,
    "sourcePackageResourceReportsConsistent": True,
    "review": "local scoped self-review; no independent reviewer"}
(out / "docs-qa.json").write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n")
print(json.dumps(result, ensure_ascii=False, indent=2))
assert not broken and not whitespace
