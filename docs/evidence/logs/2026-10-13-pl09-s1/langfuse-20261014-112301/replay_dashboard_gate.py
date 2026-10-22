import os,json,httpx
from pathlib import Path
out=Path(__file__).resolve().parent;payload=out/'telemetry-live'
links=[]
for line in (payload/'medusa-otel-spans.jsonl').read_text().splitlines():
 for span in json.loads(line)['resourceSpans'][0]['scopeSpans'][0]['spans']:
  if span.get('links'):links.append(span)
assert len(links)==1
with httpx.Client(trust_env=False,timeout=10,auth=(os.environ['AI_LANGFUSE_PUBLIC_KEY'],os.environ['AI_LANGFUSE_SECRET_KEY'])) as client:
 root=links[0];response=client.get('http://127.0.0.1:13090/api/public/traces/'+root['traceId']);response.raise_for_status();data=response.json();remote=next(s for s in data['observations'] if s['id']==root['spanId']);meta=remote.get('metadata') or {}
 receipt={'traceId':root['traceId'],'expectedOriginal':root['links'][0],'storedReplayOfTraceId':meta.get('replayOfTraceId'),'storedReplayOfSpanId':meta.get('replayOfSpanId'),'allBusinessCallsZero':all(meta.get(k)==0 for k in ['modelCalls','toolCalls','retries']),'pythonDispatchAbsent':not any(s['name'] in ['python.turn','model','tool','medusa.dispatch'] for s in data['observations'])};(out/'replay-dashboard-red.json').write_text(json.dumps(receipt,indent=2)+'\n');print(json.dumps(receipt,indent=2));assert receipt['storedReplayOfTraceId']==root['links'][0]['traceId'] and receipt['storedReplayOfSpanId']==root['links'][0]['spanId'],'Langfuse does not persist OTLP native links; need safe generated-ID compatibility metadata'
