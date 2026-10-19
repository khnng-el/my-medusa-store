import os,json,httpx
from pathlib import Path
out=Path(__file__).resolve().parent
sources=[]
for p in (out/'telemetry-live').glob('*-otel-spans.jsonl'):
 for line in p.read_text().splitlines():
  b=json.loads(line);sources.extend(b.get('spans',b.get('resourceSpans',[{'scopeSpans':[{'spans':[]}]}])[0]['scopeSpans'][0]['spans']))
with httpx.Client(trust_env=False,timeout=10,auth=(os.environ['AI_LANGFUSE_PUBLIC_KEY'],os.environ['AI_LANGFUSE_SECRET_KEY'])) as client:
 rows=[]
 for id in sorted({s['traceId'] for s in sources}):
  d=client.get('http://127.0.0.1:13090/api/public/traces/'+id).json()
  for s in d.get('observations',[]):
   meta=s.get('metadata') or {};original=next(x for x in sources if x['spanId']==s['id'])
   if original.get('links') or s['name'] in ['python.turn','medusa.turn']:
    rows.append({'traceId':id,'spanId':s['id'],'name':s['name'],'attributeKeys':list((meta.get('attributes') or {}).keys()),'scope':meta.get('scope'),'resourceAttributes':meta.get('resourceAttributes'),'expectedLinks':original.get('links',[]),'linkTargetsFoundInResponse':[{'traceId':l['traceId'],'traceIdPresent':l['traceId'] in json.dumps(s),'spanIdPresent':l['spanId'] in json.dumps(s)} for l in original.get('links',[])],'level':s.get('level'),'statusMessagePresent':bool(s.get('statusMessage')),'calculatedCost':s.get('calculatedTotalCost'),'metaCostState':meta.get('costState')})
 receipt={'sourceSpanCount':len(sources),'details':rows};(out/'metadata-wrapper-shapes.json').write_text(json.dumps(receipt,indent=2)+'\n');print(json.dumps(receipt,indent=2))
