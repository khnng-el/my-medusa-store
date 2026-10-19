from pathlib import Path
import hashlib, json, subprocess
root=Path(__file__).resolve().parents[4]
out=Path(__file__).resolve().parent
before=json.loads((out/"before-hashes.json").read_text())
allowed={
 "apps/backend/integration-tests/ai-pipeline/python-checkpoint.spec.ts",
 "apps/backend/integration-tests/ai-pipeline/python-memory-runtime.spec.ts",
 "apps/backend/integration-tests/ai-pipeline/python-memory.spec.ts",
 "apps/backend/integration-tests/ai-pipeline-runner.cjs",
 "apps/backend/integration-tests/ai-pipeline-safety.cjs",
 "apps/backend/src/api/middlewares.ts", "apps/backend/src/api/store/ai/turn-http.ts",
 "apps/backend/src/modules/ai-conversation/preference-service.ts", "apps/backend/src/modules/ai-conversation/service.ts",
 "apps/storefront/.env.template", "apps/storefront/next.config.js", "apps/storefront/package.json",
 "apps/storefront/src/modules/layout/templates/nav/index.tsx", "pnpm-lock.yaml",
}
changed=[];missing=[]
for name,digest in before.items():
 p=root/name
 assert not(p.name.startswith(".env") and p.name!=".env.template")
 if not p.exists(): missing.append(name)
 elif hashlib.sha256(p.read_bytes()).hexdigest()!=digest: changed.append(name)
assert not missing and set(changed)<=allowed,(missing,changed)
release={}
for folder in ["apps/backend/src","apps/backend/integration-tests","apps/ai-service/src","apps/ai-service/tests","apps/ai-service/scripts","apps/storefront/src","apps/storefront/scripts","apps/storefront/e2e","apps/storefront/tests"]:
 for p in (root/folder).rglob("*"):
  if p.is_file() and p.suffix in {".ts",".tsx",".cjs",".mjs",".js",".py",".json",".sql"} and "__pycache__" not in p.parts:
   release[str(p.relative_to(root))]=hashlib.sha256(p.read_bytes()).hexdigest()
release["apps/storefront/playwright.config.ts"]=hashlib.sha256((root/"apps/storefront/playwright.config.ts").read_bytes()).hexdigest()
new=set(release)-set(before)
expected={
 "apps/ai-service/tests/ui_test_server.py",
 "apps/backend/integration-tests/ai-pipeline/storefront-ui.spec.ts",
 "apps/backend/src/api/store/ai/presentation-http.ts",
 "apps/backend/src/api/store/ai/sessions/[id]/presentation/route.ts",
 "apps/backend/src/lib/ai/__tests__/presentation.unit.spec.ts",
 "apps/backend/src/lib/ai/presentation.ts", "apps/backend/src/workflows/ai-presentation.ts",
 "apps/storefront/e2e/ai-chat.spec.ts", "apps/storefront/playwright.config.ts",
 "apps/storefront/scripts/ai-browser-command.cjs", "apps/storefront/scripts/ai-browser-runner.cjs", "apps/storefront/scripts/ai-check-runner.cjs",
 "apps/storefront/src/app/[countryCode]/(assistant)/assistant/page.tsx",
 "apps/storefront/src/lib/ai-ui/client-state.ts", "apps/storefront/src/lib/ai-ui/contracts.ts", "apps/storefront/src/lib/ai-ui/credential-guard.ts",
 "apps/storefront/src/lib/ai-ui/server.ts", "apps/storefront/src/lib/ai-ui/request-context.ts", "apps/storefront/src/lib/ai-ui/session.ts",
 "apps/storefront/src/lib/data/ai-chat.ts", "apps/storefront/src/modules/chat/components/ai-chat/index.tsx",
 "apps/storefront/src/modules/chat/components/ai-preferences/index.tsx", "apps/storefront/src/modules/chat/components/ui-error.ts",
 "apps/storefront/tests/ai-ui.test.mjs",
}
assert new==expected,(new-expected,expected-new)
protected=[n for n in before if n.startswith(("apps/ai-service/src/","apps/ai-service/scripts/","ai-evals/")) or "/migrations/" in n or "/models/" in n or n in {"apps/ai-service/tests/conftest.py","apps/ai-service/uv.lock","apps/ai-service/pyproject.toml","apps/backend/package.json","apps/backend/.env.template","package.json"}]
assert not set(protected)&set(changed)
baseline=json.loads((out/"baseline.json").read_text())
for cmd,key in [(["git","branch","--show-current"],"branch"),(["git","rev-parse","HEAD"],"head")]:
 assert subprocess.check_output(["rtk","proxy",*cmd],cwd=root,text=True).strip()==baseline[key]
package=json.loads((root/"apps/storefront/package.json").read_text())
assert package["devDependencies"]["@playwright/test"]=="1.56.1"
assert json.loads((root/"package.json").read_text())["packageManager"]=="pnpm@10.11.1"
result={"baselineFiles":len(before),"changedBaseline":sorted(changed),"newSourceFiles":sorted(new),"missing":missing,"onlyAuthorizedBaselineChanges":True,"protectedFilesUnchanged":protected,"pythonRuntimeScriptsLocksAndNetworkGuardUnchanged":True,"existingMedusaModelsMigrationsAndSqlUnchanged":True,"legacyEvalAndHeldOutUnchanged":True,"backendRootDependenciesUnchanged":True,"storefrontDependencyChange":"pnpm-generated Playwright1.56.1 dev only","releaseSourceHashes":release,"branch":baseline["branch"],"head":baseline["head"]}
(out/"source-audit.json").write_text(json.dumps(result,indent=2)+"\n")
print(json.dumps({k:v for k,v in result.items() if k not in {"releaseSourceHashes","protectedFilesUnchanged"}},indent=2))
