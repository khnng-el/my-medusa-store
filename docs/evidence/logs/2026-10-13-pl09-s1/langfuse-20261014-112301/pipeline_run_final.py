import os,subprocess,json,time
from pathlib import Path
root=Path('/Users/ngockhanh/Documents/my-medusa-store');out=Path(__file__).resolve().parent
fields={"AI_TEST_DASHBOARD":"1","AI_PYTHON_CHECKPOINT_MODE":"off","AI_PYTHON_RETRIEVAL_MODE":"bm25","XDG_CONFIG_HOME":"/private/tmp/medusa-pl09-s1-config","MEDUSA_DISABLE_TELEMETRY":"true","AI_PYTHON_TEST_EVIDENCE_DIR":str(out/'telemetry-live-final')}
env={**os.environ,**fields};command=['rtk','proxy','corepack','pnpm','exec','node','integration-tests/ai-pipeline-runner.cjs','telemetry'];start=time.monotonic()
with (out/'telemetry-live-final.log').open('w') as log:p=subprocess.run(command,cwd=root/'apps/backend',env=env,stdout=log,stderr=subprocess.STDOUT,timeout=240)
(out/'telemetry-live-final-command.json').write_text(json.dumps({"command":command,"cwd":str(root/'apps/backend'),"testEnvironment":fields,"exitCode":p.returncode,"elapsedSeconds":time.monotonic()-start},indent=2)+'\n')
print((out/'telemetry-live-final.log').read_text()[-4000:]);raise SystemExit(p.returncode)
