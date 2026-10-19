"""Official CLI generation in a copied, dotenv-free, owned test project."""
from pathlib import Path
import getpass
import hashlib
import json
import os
import re
import secrets
import shutil
import subprocess
import tempfile
import time

ROOT = Path('/Users/ngockhanh/Documents/my-medusa-store')
BACKEND = ROOT / 'apps/backend'
OUT = ROOT / 'docs/evidence/logs/2026-10-11-pl06-s1'
database = 'medusa_ai_test_p04_' + time.strftime('%Y%m%d%H%M%S', time.gmtime()) + '_' + secrets.token_hex(4)
user = getpass.getuser()
assert re.fullmatch(r'[a-zA-Z_][a-zA-Z0-9_-]{0,62}', user)
env = dict(os.environ, NODE_ENV='test', AI_TEST_NO_DOTENV='1', DB_TEMP_NAME=database,
    DATABASE_URL=f'postgres://{user}@localhost:5432/{database}',
    JWT_SECRET=secrets.token_hex(32), COOKIE_SECRET=secrets.token_hex(32),
    AI_PYTHON_MEMORY_MODE='off', DEEPSEEK_API_KEY='', XDG_CONFIG_HOME='/private/tmp/medusa-pl06-s1-config',
    NODE_OPTIONS=f'--require={BACKEND}/integration-tests/ai-test-no-dotenv.cjs',
    PGHOST='localhost', PGPORT='5432', PGUSER=user, PGPASSWORD='', PGDATABASE='postgres', PGOPTIONS='', PGCONNECT_TIMEOUT='5')
env.pop('PGSERVICE', None)
env.pop('PGSERVICEFILE', None)
sql = ['rtk', 'proxy', 'psql', '-X', '-At', '-v', 'ON_ERROR_STOP=1']
def query(statement):
    return subprocess.run(sql + ['-c', statement], env=env, check=True, text=True, capture_output=True).stdout.strip()
assert query(f"SELECT count(*) FROM pg_database WHERE datname = '{database}'") == '0'
temp = Path(tempfile.mkdtemp(prefix='medusa-pl06-s1-', dir='/private/tmp'))
original = BACKEND / 'src/modules/ai-conversation/migrations'
hashes = {p.name: hashlib.sha256(p.read_bytes()).hexdigest() for p in original.iterdir() if p.is_file()}
report = {'database': database, 'temporaryProject': str(temp), 'dotenv': 'SDK config disabled by preload; temp config has no loadEnv', 'before': hashes, 'newMigrations': []}
try:
    query(f'CREATE DATABASE "{database}"')
    shutil.copytree(BACKEND / 'src', temp / 'src')
    shutil.copyfile(BACKEND / 'tsconfig.json', temp / 'tsconfig.json')
    shutil.copyfile(BACKEND / 'package.json', temp / 'package.json')
    (temp / 'node_modules').symlink_to(BACKEND / 'node_modules', target_is_directory=True)
    (temp / 'medusa-config.ts').write_text('''import { defineConfig } from "@medusajs/framework/utils"
module.exports = defineConfig({ projectConfig: { databaseUrl: process.env.DATABASE_URL,
  http: { storeCors: "http://localhost:8000", adminCors: "http://localhost:9000", authCors: "http://localhost:8000",
    jwtSecret: process.env.JWT_SECRET, cookieSecret: process.env.COOKIE_SECRET } },
  modules: [{ resolve: "./src/modules/ai-conversation" }] })
''')
    command = ['rtk', 'proxy', 'corepack', 'pnpm', '--dir', str(temp), 'exec', 'medusa', 'db:generate', 'ai_conversation']
    report['command'] = command
    result = subprocess.run(command, env=env, text=True, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, timeout=120)
    print(result.stdout)
    report['exitCode'] = result.returncode
    assert result.returncode == 0
    generated = temp / 'src/modules/ai-conversation/migrations'
    new = [p for p in generated.glob('Migration*.ts') if p.name not in hashes]
    assert len(new) == 1, [p.name for p in new]
    text = new[0].read_text()
    (OUT / (new[0].stem + '-generated.txt')).write_text(text)
    report['generatedSqlArtifact'] = new[0].stem + '-generated.txt'
    assert 'create table if not exists "ai_turn_execution"' in text
    # The CLI cleans a constraint on the new table before creating its index.
    # Permit that generated statement, while refusing any old-table mutation.
    tables = re.findall(r'(?:alter table(?: if exists)?|create table(?: if not exists)?|drop table(?: if exists)?|\bon)\s+"([a-z_]+)"', text, re.I)
    assert tables and set(tables) == {'ai_turn_execution'}, tables
    assert '"ai_conversation"' not in text and '"ai_message"' not in text and '"ai_preference"' not in text
    for name, digest in hashes.items():
        if name != '.snapshot-ai-conversation.json':
            assert hashlib.sha256((generated / name).read_bytes()).hexdigest() == digest
    shutil.copyfile(new[0], original / new[0].name)
    shutil.copyfile(generated / '.snapshot-ai-conversation.json', original / '.snapshot-ai-conversation.json')
    report['newMigrations'] = [new[0].name]
    report['migrationSha256'] = hashlib.sha256(new[0].read_bytes()).hexdigest()
finally:
    if query(f"SELECT count(*) FROM pg_database WHERE datname = '{database}'") == '1':
        query(f'DROP DATABASE "{database}" WITH (FORCE)')
    report['remainingTestDatabases'] = query(f"SELECT count(*) FROM pg_database WHERE datname = '{database}'")
    shutil.rmtree(temp)
    report['temporaryProjectRemoved'] = not temp.exists()
    (OUT / f'migration-generation-{database}.json').write_text(json.dumps(report, indent=2) + '\n')
    print(json.dumps({k: report[k] for k in ['database', 'newMigrations', 'remainingTestDatabases', 'temporaryProjectRemoved']}))
