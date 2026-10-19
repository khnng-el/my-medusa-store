from pathlib import Path
from datetime import datetime,timezone
import json,os,subprocess,shutil
out=Path(__file__).resolve().parent
p=Path("/private/tmp/medusa-pl08-s1-next-2HkSVR")
assert p.parent==Path("/private/tmp") and not p.is_symlink()
assert json.loads((p/"package.json").read_text())["name"]=="@dtc/storefront"
assert os.readlink(p/"node_modules")=="/Users/ngockhanh/Documents/my-medusa-store/apps/storefront/node_modules"
created=datetime.fromtimestamp(p.stat().st_birthtime,timezone.utc).isoformat()
assert created.startswith("2026-10-13T04:07:17")
assert "medusa_ai_test_p04_20261013040710_52f65098" in (out/"browser-full-first.log").read_text()
assert not list(p.glob(".env*"))
r=subprocess.run(["rtk","proxy","lsof","-a","-d","cwd","+D",str(p),"-t"],capture_output=True,text=True,timeout=10)
assert r.returncode==1 and not r.stdout.strip(),"OWNED_COPY_IN_USE"
shutil.rmtree(p)
result={"removedOwnedCopy":str(p),"creationTimeUTC":created,"fixtureDatabase":"medusa_ai_test_p04_20261013040710_52f65098","packageAndDependencySymlinkOwnershipVerified":True,"noEnvFiles":True,"noProcessCwdReferences":True,"reason":"early180s runner timeout interrupted finally"}
(out/"owned-copy-cleanup.json").write_text(json.dumps(result,indent=2)+"\n");print(json.dumps(result,indent=2))
