import json,hashlib
from pathlib import Path
root=Path('/Users/ngockhanh/Documents/my-medusa-store')
out=root/'docs/evidence/logs/2026-10-07-ag03-s1'
def digest(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def write(name,data): (out/name).write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
old=json.loads((root/'docs/evidence/logs/2026-10-07-ag02-s1/source-hashes.json').read_text())['files']
files=set(old)
files.update(str(p.relative_to(root)) for folder in ['apps/backend/src/lib/ai','apps/backend/integration-tests/ai-pipeline','apps/backend/src/scripts','ai-evals/scripts'] for p in (root/folder).rglob('*') if p.is_file() and p.suffix in ['.ts','.json'])
hashes={name:digest(root/name) for name in sorted(files)}
changed=[name for name in old if old[name]!=hashes[name]]
stable=['package.json','apps/backend/package.json','apps/storefront/package.json','pnpm-lock.yaml',
 'apps/backend/src/lib/ai/baseline.ts','apps/backend/src/lib/ai/prompts/baseline.ts',
 'apps/backend/src/lib/ai/adapters/medusa-catalog.ts','apps/backend/src/lib/ai/adapters/medusa-commerce.ts',
 'apps/backend/src/lib/ai/adapters/qdrant-knowledge.ts','apps/backend/src/lib/ai/adapters/fallback-knowledge.ts']
assert all(old[name]==hashes[name] for name in stable)
write('source-hashes.json',{'phase':'AG-03-S1','baseCommit':'b08e6d9d3a8b75de2902e8a0cf4f9f179237b40c','branch':'feat/p00-foundation','dirty':True,'files':hashes,'ag02Comparison':{'changed':changed,'missingFiles':[],'newlyCoveredFiles':sorted(files-set(old))},'dependenciesAndLockUnchangedSinceAG02':True,'unchangedBoundaries':stable,'actualEnvFilesHashed':False,'heldOutRead':False})
def lines(label,prefix):
 return [json.loads(line.split(prefix,1)[1]) for line in (out/(label+'.log')).read_text().splitlines() if prefix in line]
records=lines('advisor-integration-first','AI_ADVISOR_ACCEPTANCE ')
assert len(records)==16
write('advisor-acceptance.json',{'tests':15,'recordCount':len(records),'successRecords':sum('result' in x for x in records),'expectedErrorRecords':sum('errorCode' in x for x in records),'level':'scripted-medusa-db-bm25','semanticAudit':'pending','records':records})
support=lines('combined-source-acceptance','AI_SUPPORT_ACCEPTANCE ')
assert len(support)==17
write('support-acceptance.json',{'tests':16,'recordCount':len(support),'level':'scripted-agents-real-qdrant-test-double-vectors','records':support})
semantic=lines('combined-source-acceptance','AI_SUPPORT_SEMANTIC ')[0]
assert semantic['contractPassed']==16 and semantic['contractFailures']==0
smoke=[json.loads(line) for line in (out/'policy-smoke-final.log').read_text().splitlines() if line.startswith('{"runId"')][0]
runs={'support':semantic['runId'],'smoke':smoke['runId']}
verification={}
for kind,runid in runs.items():
 m=json.loads((root/'ai-evals/runs'/runid/'manifest.json').read_text())
 src=m['sourceHashes']; wrong=[name for name,value in src.items() if digest(root/'apps/backend/src/lib/ai'/name)!=value]
 assert not wrong,(kind,wrong)
 verification[kind]={'runId':runid,'sourceFilesVerified':len(src),'mismatches':wrong}
 if kind=='support':
  assert all(digest(root/'apps/backend/integration-tests/ai-pipeline'/name)==value for name,value in m['testSources'].items())
write('run-source-verification.json',verification)
locks=root/'apps/backend/.cache/knowledge-writer-locks'
remaining=[str(p.relative_to(root)) for p in locks.iterdir()] if locks.exists() else []
assert remaining==[]
cache=root/'apps/backend/.cache/ai-models/e5-761b726dd34fb83930e26aab4e9ac3899aa1fa78'
write('resource-detail.json',{'writerLocks':remaining,'modelCacheRetained':cache.is_dir(),'postgresAllocatedThisBatch':True,'postgresMode':'isolated guarded Medusa test DBs only','persistentComposeStarted':False,'resourceCountsSee':['resources-final.log','pg-test-audit.log','dev-audit.log']})
print(json.dumps({'files':len(hashes),'changedSinceAG02':changed,'advisorRecords':len(records),'supportRecords':len(support),'runVerification':verification,'writerLocks':remaining,'modelCacheRetained':cache.is_dir()},ensure_ascii=False))
