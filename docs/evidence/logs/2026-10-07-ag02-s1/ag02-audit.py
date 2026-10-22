import json,hashlib,re,subprocess
from pathlib import Path
root=Path('/Users/ngockhanh/Documents/my-medusa-store')
out=root/'docs/evidence/logs/2026-10-07-ag02-s1'
def digest(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def write(name,data): (out/name).write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
old=json.loads((root/'docs/evidence/logs/2026-10-07-pl04/source-hashes.json').read_text())['files']
files=set(old)
files.update(str(p.relative_to(root)) for folder in ['apps/backend/src/lib/ai','apps/backend/integration-tests/ai-pipeline','apps/backend/src/scripts','ai-evals/scripts'] for p in (root/folder).rglob('*') if p.is_file() and p.suffix in ['.ts','.json'])
hashes={name:digest(root/name) for name in sorted(files)}
changed=[name for name in old if old[name]!=hashes[name]]
stable=['package.json','apps/backend/package.json','apps/storefront/package.json','pnpm-lock.yaml']
assert all(old[name]==hashes[name] for name in stable)
write('source-hashes.json',{'phase':'AG-02-S1','baseCommit':old and 'b08e6d9d3a8b75de2902e8a0cf4f9f179237b40c','branch':'feat/p00-foundation','dirty':True,'files':hashes,'pl04Comparison':{'changed':changed,'missingFiles':[],'newlyCoveredFiles':sorted(files-set(old))},'dependenciesAndLockUnchangedSincePL04':True,'actualEnvFilesHashed':False,'heldOutRead':False})
records=[]
for line in (out/'support-acceptance-green.log').read_text().splitlines():
 if 'AI_SUPPORT_ACCEPTANCE ' in line: records.append(json.loads(line.split('AI_SUPPORT_ACCEPTANCE ',1)[1]))
assert len(records)==15
write('support-acceptance.json',{'tests':14,'recordCount':len(records),'level':'scripted-support-real-qdrant-test-double-vectors','records':records})
runs={'support':'ag02-support-20261007070536253-be9a0e1b','retrieval':'pl04-retrieval-20261007070701412-0003b20b','smoke':'p03-policy-offline-20261007070543660'}
verification={}
for kind,runid in runs.items():
 m=json.loads((root/'ai-evals/runs'/runid/'manifest.json').read_text())
 src=m.get('sourceHashes')
 if kind=='retrieval':
  src=m['sources']
 assert src, (kind,list(m.get('hashes',{})))
 sourcebase=root if kind=='retrieval' else root/'apps/backend/src/lib/ai'
 wrong=[name for name,value in src.items() if digest(sourcebase/name)!=value]
 assert not wrong,(kind,wrong)
 verification[kind]={'runId':runid,'sourceFilesVerified':len(src),'mismatches':wrong}
 if kind=='support':
  assert all(digest(root/'apps/backend/integration-tests/ai-pipeline'/name)==value for name,value in m['testSources'].items())
  s=json.loads((root/'ai-evals/runs'/runid/'summary.json').read_text())
  assert s['contractPassed']==16 and s['contractFailures']==0
write('run-source-verification.json',verification)
locks=root/'apps/backend/.cache/knowledge-writer-locks'
remaining=[str(p.relative_to(root)) for p in locks.iterdir()] if locks.exists() else []
assert remaining==[]
cache=root/'apps/backend/.cache/ai-models/e5-761b726dd34fb83930e26aab4e9ac3899aa1fa78'
write('resource-detail.json',{'writerLocks':remaining,'modelCacheRetained':cache.is_dir(),'postgresAllocatedThisBatch':False,'persistentComposeStarted':False,'resourceCountsSee':['resources-final.log','pg-test-audit.log','dev-audit.log']})
print(json.dumps({'files':len(hashes),'changedSincePL04':changed,'supportRecords':len(records),'runVerification':verification,'writerLocks':remaining,'modelCacheRetained':cache.is_dir()},ensure_ascii=False))
