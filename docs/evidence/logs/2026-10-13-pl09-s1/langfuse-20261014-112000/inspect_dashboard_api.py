import os,json,httpx
from pathlib import Path
out=Path(__file__).resolve().parent
with httpx.Client(trust_env=False,timeout=10,auth=(os.environ['AI_LANGFUSE_PUBLIC_KEY'],os.environ['AI_LANGFUSE_SECRET_KEY'])) as client:
 response=client.get('http://127.0.0.1:13090/api/public/traces',params={'limit':100});response.raise_for_status();traces=response.json()['data'];rows=[]
 for trace in traces:
  value=client.get('http://127.0.0.1:13090/api/public/traces/'+trace['id']);value.raise_for_status();data=value.json()
  observations=data.get('observations',[])
  rows.append({'traceId':trace['id'],'traceKeys':sorted(data),'spanCount':len(observations),'spanKeys':sorted(observations[0]) if observations else [],'metadataKeys':sorted({k for s in observations for k in (s.get('metadata') or {})}),'spanNames':sorted({s.get('name') for s in observations}),'nonEmptyInputOutput':any(s.get('input') or s.get('output') for s in observations),'traceInputOutputNonEmpty':bool(data.get('input') or data.get('output'))})
 receipt={'evidenceLevel':'authenticated-real-Langfuse-REST','traceCount':len(traces),'rows':rows};(out/'dashboard-api-shape.json').write_text(json.dumps(receipt,indent=2)+'\n');print(json.dumps(receipt,indent=2))
