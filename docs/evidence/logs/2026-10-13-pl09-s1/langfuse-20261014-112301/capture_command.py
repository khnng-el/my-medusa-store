import subprocess,sys,time,json
from pathlib import Path
out=Path(__file__).resolve().parent
label=sys.argv[1];command=sys.argv[2:];start=time.monotonic()
with (out/(label+".log")).open("w") as log:
 p=subprocess.run(command,stdout=log,stderr=subprocess.STDOUT)
receipt={"label":label,"command":command,"exitCode":p.returncode,"elapsedSeconds":time.monotonic()-start}
(out/(label+"-command.json")).write_text(json.dumps(receipt,indent=2)+"\n")
print((out/(label+".log")).read_text()[-2000:]);print(json.dumps(receipt));raise SystemExit(p.returncode)
