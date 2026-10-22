from pathlib import Path
import hashlib
import json
import os
import subprocess
import tarfile
import time
import zipfile

root = Path(__file__).resolve().parents[4]
out = root / 'docs/evidence/logs/2026-10-11-pl06-s1'
before = json.loads((out / 'before-hashes.json').read_text())
allowed = {'apps/backend/src/workflows/ai-python-tools.ts', 'apps/backend/src/workflows/ai-python-authority.ts', 'apps/backend/integration-tests/ai-pipeline-safety.cjs', 'apps/backend/src/lib/ai/python-bridge/lease.ts', 'apps/backend/src/workflows/ai-memory-authority.ts', 'apps/backend/src/modules/ai-conversation/service.ts', 'apps/backend/src/lib/ai/__tests__/pipeline-runner.unit.spec.ts', 'apps/backend/src/workflows/ai-python-turn.ts', 'apps/backend/integration-tests/ai-pipeline/python-memory-runtime.spec.ts', 'apps/ai-service/README.md', 'apps/backend/integration-tests/ai-pipeline/python-checkpoint.spec.ts', 'apps/backend/integration-tests/ai-pipeline/python-memory.spec.ts', 'apps/backend/src/modules/ai-conversation/contracts.ts', 'apps/backend/src/modules/ai-conversation/migrations/.snapshot-ai-conversation.json'}
changed, missing = [], []
for filename, digest in before.items():
 path = root / filename
 assert not (path.name.startswith('.env') and path.name != '.env.template')
 if not path.exists(): missing.append(filename)
 elif hashlib.sha256(path.read_bytes()).hexdigest() != digest: changed.append(filename)
assert not missing and set(changed) <= allowed, (missing, changed)
protected = [n for n in before if n.endswith(('package.json', 'pnpm-lock.yaml', 'pyproject.toml', 'uv.lock')) or
 '/models/' in n or ('/migrations/' in n and n.endswith(('.ts', '.sql'))) or n.endswith('tests/conftest.py')]
assert not set(protected) & set(changed)
sources = {str(p.relative_to(root)): hashlib.sha256(p.read_bytes()).hexdigest()
 for p in (root / 'apps/ai-service/src/medusa_ai').rglob('*')
 if p.suffix in {'.py', '.json', '.sql'} and '__pycache__' not in p.parts}
dist = Path('/private/tmp/medusa-pl06-s1-artifacts-20261011')
wheel, sdist = dist / 'medusa_ai_service-0.1.0-py3-none-any.whl', dist / 'medusa_ai_service-0.1.0.tar.gz'
with zipfile.ZipFile(wheel) as archive:
 for filename, digest in sources.items(): assert hashlib.sha256(archive.read(filename.split('/src/')[1])).hexdigest() == digest
 assert not any('.cache/' in n or '.venv/' in n or '.env' in n or '..' in Path(n).parts or Path(n).is_absolute() for n in archive.namelist())
 assert not any((n.external_attr >> 16) & 0o170000 == 0o120000 for n in archive.infolist())
 extract = dist / 'wheel-src'; extract.mkdir(exist_ok=True); archive.extractall(extract)
with tarfile.open(sdist) as archive:
 assert not any('/.cache/' in p.name or '/.venv/' in p.name or '/.env' in p.name or p.issym() or p.islnk() or '..' in Path(p.name).parts or Path(p.name).is_absolute() for p in archive.getmembers())
 for filename, digest in sources.items():
  member = archive.extractfile('medusa_ai_service-0.1.0/' + filename.split('apps/ai-service/')[1])
  assert member and hashlib.sha256(member.read()).hexdigest() == digest
 for filename in ['pyproject.toml', 'uv.lock', 'README.md']:
  member = archive.extractfile('medusa_ai_service-0.1.0/' + filename)
  assert member and member.read() == (root / 'apps/ai-service' / filename).read_bytes()
settings = {'AI_PROVIDER':'deepseek', 'AI_MODEL':'deepseek-flash', 'AI_PYTHON_RETRIEVAL_MODE':'bm25', 'AI_PYTHON_VECTOR_THRESHOLD':'0.86'}
fingerprints = {}
for mode in ['off', 'medusa']:
 fingerprints[mode] = {}
 for label, source in [('source', root / 'apps/ai-service/src'), ('wheel', extract)]:
  script = "import json; import medusa_ai.memory as p; from medusa_ai.checkpoints.fingerprint import runtime_fingerprint; print(json.dumps({'fingerprint':runtime_fingerprint(),'module':p.__file__}))"
  result = subprocess.run(['rtk', 'proxy', str(root / 'apps/ai-service/.venv/bin/python'), '-c', script],
   env={'PATH':os.environ['PATH'], 'PYTHONPATH':str(source), **settings, 'AI_PYTHON_MEMORY_MODE':mode}, capture_output=True, text=True, timeout=10)
  assert result.returncode == 0, result.stderr
  data = json.loads(result.stdout); assert Path(data['module']).is_relative_to(source)
  fingerprints[mode][label] = data['fingerprint']
 assert fingerprints[mode]['source'] == fingerprints[mode]['wheel']
assert fingerprints['off']['source'] != fingerprints['medusa']['source']
services = []
for mode, pattern, required in [('off', 'regression-PY04T2/checkpoint-service-*.json', 21), ('medusa', 'regression-PY04T3-runtime/memory-runtime-service-*.json', 14)]:
 records = [(p, json.loads(p.read_text())) for p in sorted(out.glob(pattern))]
 records = [(p,d) for p,d in records if len(d.get('cases', [])) == required]
 assert records, (mode, pattern)
 for p, data in records:
  assert data['runtimeVersion'] == fingerprints[mode]['source'], (p, 'service fingerprint mismatch')
  services.append(str(p.relative_to(out)))
for sql in ['001_checkpoint.sql', '002_native_execution.sql']:
 name = 'apps/ai-service/src/medusa_ai/checkpoints/migrations/' + sql
 assert sources[name] == before[name]
migration = root / 'apps/backend/src/modules/ai-conversation/migrations/Migration20261011145309.ts'
reports = [json.loads(p.read_text()) for p in out.glob('migration-generation-*.json')]
assert any(d.get('newMigrations') == [migration.name] and d.get('migrationSha256') == hashlib.sha256(migration.read_bytes()).hexdigest() for d in reports)
assert not any(n.endswith('.ts') and '/migrations/' in n for n in changed)
new_code = []
for folder, suffixes in [('apps/ai-service/src', {'.py','.json','.sql'}), ('apps/ai-service/tests', {'.py'}),
 ('apps/backend/src', {'.ts'}), ('apps/backend/integration-tests', {'.ts','.cjs'})]:
 new_code += [str(p.relative_to(root)) for p in (root/folder).rglob('*') if p.is_file() and p.suffix in suffixes and '__pycache__' not in p.parts and str(p.relative_to(root)) not in before]
expected_new = {
 'apps/ai-service/tests/reservation_test_server.py',
 'apps/backend/integration-tests/ai-pipeline/turn-reservation-runtime.spec.ts',
 'apps/backend/integration-tests/ai-pipeline/turn-reservation.spec.ts',
 'apps/backend/integration-tests/ai-turn-reload.ts',
 'apps/backend/src/lib/ai/__tests__/turn-reservation.unit.spec.ts',
 'apps/backend/src/lib/ai/execution/contracts.ts',
 'apps/backend/src/modules/ai-conversation/migrations/Migration20261011145309.ts',
 'apps/backend/src/modules/ai-conversation/models/turn-execution.ts',
 'apps/backend/src/modules/ai-conversation/turn-execution-service.ts',
}
assert set(new_code) == expected_new, new_code
release_hashes = {}
for folder, suffixes in [('apps/backend/src', {'.ts'}), ('apps/backend/integration-tests', {'.ts', '.cjs'}),
 ('apps/ai-service/src', {'.py','.json','.sql'}), ('apps/ai-service/tests', {'.py'})]:
 for p in (root/folder).rglob('*'):
  if p.is_file() and p.suffix in suffixes and '__pycache__' not in p.parts:
   release_hashes[str(p.relative_to(root))] = hashlib.sha256(p.read_bytes()).hexdigest()
result = {'baselineFiles':len(before), 'changedBaseline':changed, 'missing':missing, 'filesOutsideCapturedBaseline':sorted(new_code),
 'onlyAuthorizedBaselineChanges':True, 'rootBackendPythonDependenciesAndLockfilesUnchanged':True,
 'existingMedusaModelsMigrationsAndSql001002Unchanged':True, 'pytestNetworkGuardUnchanged':True,
 'updatedGeneratedSchemaSnapshot':'apps/backend/src/modules/ai-conversation/migrations/.snapshot-ai-conversation.json',
 'newMedusaMigration':str(migration.relative_to(root)), 'packagedSourcesMatched':len(sources),
 'pythonSourceHashes':sources, 'releaseSourceHashes':release_hashes, 'migrationSqlPackaged':['001_checkpoint.sql','002_native_execution.sql'],
 'cachesEnvAndSymlinksExcluded':True, 'fingerprints':fingerprints, 'matchingSuccessfulServiceReports':services,
 'serviceRuntimeMatchesRelease':True, 'artifactHashes':{p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in [wheel,sdist]},
 'elapsedWallSecondsSinceBaseline':time.time()-json.loads((out/'baseline.json').read_text())['epoch']}
(out/'source-audit.json').write_text(json.dumps(result,indent=2)+'\n')
print(json.dumps({k:v for k,v in result.items() if k not in {'pythonSourceHashes','releaseSourceHashes'}},indent=2))
