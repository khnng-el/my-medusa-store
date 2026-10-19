from pathlib import Path
import json, os, subprocess
out=Path(__file__).resolve().parent
name="medusa_ai_test_p04_20261013040710_52f65098"
assert name in (out/"browser-full-first.log").read_text()
env={"PATH":os.environ["PATH"],"PGPASSWORD":"","PGCONNECT_TIMEOUT":"3"}
base=["rtk","proxy","psql","-X","-h","127.0.0.1","-p","5432","-U","ngockhanh","-d","postgres","-At","-v","ON_ERROR_STOP=1","-c"]
removed=[]
for database in [name,name+"-template"]:
 sql="SELECT pg_get_userbyid(datdba)||':'||(SELECT count(*) FROM pg_stat_activity WHERE datname='"+database+"') FROM pg_database WHERE datname='"+database+"'"
 r=subprocess.run(base+[sql],env={**env,"PGOPTIONS":"-c default_transaction_read_only=on"},capture_output=True,text=True,timeout=10)
 assert r.returncode==0
 if not r.stdout.strip(): continue
 assert r.stdout.strip()=="ngockhanh:0","OWNED_DATABASE_BUSY_OR_FOREIGN"
 r=subprocess.run(base+['DROP DATABASE "'+database+'"'],env=env,capture_output=True,text=True,timeout=10)
 assert r.returncode==0,"OWNED_DATABASE_CLEANUP_FAILED"
 removed.append(database)
result={"reason":"owned early browser180s timeout before afterAll", "exactOwnedDatabasesRemoved":removed,"activeConnectionsWereZero":True,"developmentDatabaseTouched":False,"processSignals":0}
(out/"owned-timeout-cleanup.json").write_text(json.dumps(result,indent=2)+"\n");print(json.dumps(result,indent=2))
