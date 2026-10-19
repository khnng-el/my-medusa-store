from pathlib import Path
import subprocess,os,json,getpass,re
out=Path("/Users/ngockhanh/Documents/my-medusa-store/docs/evidence/logs/2026-10-07-py02")
name="medusa_ai_test_p03_20261007101031_841e377e"
assert re.fullmatch(r"medusa_ai_test_p03_20261007101031_841e377e",name)
assert "Dedicated test database: "+name+";" in (out/"session-db-regression.log").read_text()
assert json.loads((out/"db-audit.json").read_text())["residualOwnedDatabases"]==[name]
assert not (out/"owned-cleanup.json").exists(),"Cleanup is single-use"
user=getpass.getuser()
env={"PATH":os.environ["PATH"],"PGPASSWORD":"","PGCONNECT_TIMEOUT":"5"}
cmd=["psql","-X","-h","localhost","-p","5432","-U",user,"-d","postgres","-At","-v","ON_ERROR_STOP=1","-c",f"SELECT pg_get_userbyid(datdba), (SELECT count(*) FROM pg_stat_activity WHERE datname='{name}') FROM pg_database WHERE datname='{name}'"]
r=subprocess.run(cmd,env=env,text=True,capture_output=True,timeout=10)
assert r.returncode==0 and r.stdout.strip()==user+"|0","Ownership/idle check failed; nothing removed"
drop=["dropdb","-h","localhost","-p","5432","-U",user,name]
r=subprocess.run(drop,env=env,text=True,capture_output=True,timeout=10)
assert r.returncode==0,"Owned test cleanup failed"
result={"database":name,"ownerVerified":True,"activeConnections":0,"command":drop,"exitCode":r.returncode,"developmentDatabaseTouched":False}
(out/"owned-cleanup.json").write_text(json.dumps(result,indent=2)+"\n")
print(json.dumps(result))
