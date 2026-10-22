from pathlib import Path
import subprocess,os,shutil
root=Path(__file__).resolve().parents[4]
out=root/'docs/evidence/logs/2026-10-13-pl09-s1'
for label,mode,folder in [('native','python-checkpoint','native'),('public','public-turn','public-turn'),('memory-runtime','python-memory-runtime','memory-runtime'),('preferences','python-memory','preferences'),('reservation','turn-reservation','reservation'),('reservation-runtime','turn-reservation-runtime','reservation-runtime')]:
 if shutil.disk_usage(root).free<1024**3: raise SystemExit('Disk preflight<1GiB; next regression pending')
 target=out/folder;target.mkdir(exist_ok=True)
 command=['python3',str(out/'check.py'),'regression-'+label,'apps/backend','env','AI_TELEMETRY_MODE=off','AI_PYTHON_CHECKPOINT_MODE=off','AI_PYTHON_RETRIEVAL_MODE=bm25','XDG_CONFIG_HOME=/private/tmp/medusa-pl09-s1-config','MEDUSA_DISABLE_TELEMETRY=true','AI_PYTHON_TEST_EVIDENCE_DIR='+str(target),'corepack','pnpm','exec','node','integration-tests/ai-pipeline-runner.cjs',mode]
 p=subprocess.run(command,cwd=root,capture_output=True,text=True,timeout=600)
 print(label,'exit',p.returncode,p.stdout[-1800:],p.stderr[-500:],flush=True)
 if p.returncode:raise SystemExit(p.returncode)
