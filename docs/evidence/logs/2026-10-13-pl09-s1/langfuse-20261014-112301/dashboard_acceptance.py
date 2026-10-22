import os,json,httpx,math,collections,datetime,re
from pathlib import Path
OUT=Path(__file__).resolve().parent;DATA=OUT/'telemetry-live-final'
spans=[]
for p in DATA.glob('*-otel-spans.jsonl'):
 for line in p.read_text().splitlines():
  b=json.loads(line);spans.extend(b['spans'] if 'spans' in b else b['resourceSpans'][0]['scopeSpans'][0]['spans'])
def attrs(s):return {a['key']:next(iter(a['value'].values())) for a in s['attributes']}
def meta(s):return {k.removeprefix('langfuse.observation.metadata.'):v for k,v in attrs(s).items() if k.startswith('langfuse.observation.metadata.')}
by_trace=collections.defaultdict(list)
for s in spans:by_trace[s['traceId']].append(s)
assert len({s['spanId'] for s in spans})==len(spans)
remote_by_id={};traces={}
with httpx.Client(trust_env=False,timeout=10,auth=(os.environ['AI_LANGFUSE_PUBLIC_KEY'],os.environ['AI_LANGFUSE_SECRET_KEY'])) as client:
 for trace_id,expected in by_trace.items():
  r=client.get('http://127.0.0.1:13090/api/public/traces/'+trace_id);r.raise_for_status();trace=r.json();traces[trace_id]=trace
  assert not any(trace.get(k) for k in ['input','output','userId','sessionId']), 'trace privacy'
  remote=trace['observations'];assert {s['id'] for s in remote}=={s['spanId'] for s in expected}, 'stored spans must match capture exactly'
  for s in remote:remote_by_id[s['id']]=s
rows=[]
for original in spans:
 actual=remote_by_id[original['spanId']];m=actual.get('metadata') or {};expected=meta(original)
 assert actual['name']==original['name'] and actual['parentObservationId']==original.get('parentSpanId'), 'parent child mismatch'
 assert not any(actual.get(k) for k in ['input','output','statusMessage','modelParameters','model','modelId']), 'observation privacy'
 assert set(m)==set(expected)|{'attributes','scope','resourceAttributes'}, 'metadata allowlist'
 for k,v in expected.items():assert m[k]==v, 'metadata value mismatch'
 raw=m['attributes'];expected_raw=attrs(original)
 assert set(raw)==set(expected_raw), 'raw OTLP attribute key allowlist'
 for key,value in expected_raw.items():
  actual_value=raw[key]
  if type(value) in (int,float) and isinstance(actual_value,str):
   assert re.fullmatch(r"[0-9]+(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?",actual_value), 'numeric wire value only'
   assert math.isfinite(float(actual_value)) and math.isclose(float(actual_value),value,rel_tol=1e-12,abs_tol=1e-12), 'numeric normalization mismatch'
  elif type(value) is bool and isinstance(actual_value,str):
   assert actual_value==('true' if value else 'false'), 'boolean normalization mismatch'
  else:assert actual_value==value, 'raw OTLP fixed value allowlist' 
 service='medusa-ai-python' if original['name'] in ['python.turn','request','model','tool','validation','handoff','runtime','exporter','validation.finalize'] or original['name'].startswith('agent.') else 'medusa-ai-backend'
 version='python-multi-agent-v1-pl09' if service.endswith('python') else '2.19-pl09'
 assert m['resourceAttributes']=={'service.name':service,'service.version':version}
 assert m['scope']=={'name':'medusa.ai.metadata','version':'1','attributes':{}}
 assert m['costState']=='unknown'
 rows.append({'traceId':original['traceId'],'spanId':original['spanId'],'parentSpanId':original.get('parentSpanId'),'name':original['name'],'level':actual['level'],'startTime':actual['startTime'],'endTime':actual['endTime'],'metadata':expected})
replay=next(s for s in spans if s.get('links'))
rmeta=remote_by_id[replay['spanId']]['metadata'];target=replay['links'][0]
assert rmeta['replayOfTraceId']==target['traceId'] and rmeta['replayOfSpanId']==target['spanId']
assert target['traceId'] in traces and target['spanId'] in remote_by_id
assert all(rmeta[k]==0 for k in ['modelCalls','toolCalls','retries'])
assert {s['name'] for s in by_trace[replay['traceId']]}=={'medusa.turn','medusa.replay'}
retry=next(s for s in spans if s['name']=='model' and meta(s).get('code')=='rate_limit')
retry_root=next(s for s in by_trace[retry['traceId']] if s['name']=='medusa.turn');rm=meta(retry_root)
assert rm['modelCalls']==4 and rm['toolCalls']==1 and rm['retries']==1 and rm['usageState']=='unknown'
assert any(s['name']=='medusa.commit' for s in by_trace[retry['traceId']])
auth=next(s for s in spans if s['name']=='model' and meta(s).get('code')=='auth')
stale=next(s for s in spans if s['name']=='medusa.validation' and meta(s).get('code')=='invalid_response')
for failed in [auth,stale]:assert not any(s['name']=='medusa.commit' for s in by_trace[failed['traceId']])
success=json.loads((DATA/'dashboard-correlation.json').read_text())['traceId']
for role in ['coordinator','product','support','advisor']:assert any(s['name']=='agent.'+role for s in by_trace[success])
assert any(s['name']=='medusa.commit' for s in by_trace[success])
root_samples={}
for name in ['python.turn','medusa.turn']:
 group=[s for s in rows if s['name']==name];durations=sorted(s['metadata']['durationMs'] for s in group);n=len(group)
 root_samples[name]={'scope':'final scripted pilot '+name,'sampleCount':n,'windowStart':min(s['startTime'] for s in group),'windowEnd':max(s['endTime'] for s in group),'p50Ms':durations[math.ceil(n*.5)-1],'p95Ms':durations[math.ceil(n*.95)-1],'errorRate':sum(s['metadata']['status']=='error' for s in group)/n,'knownOnlyModelCalls':sum(s['metadata'].get('modelCalls',0) for s in group),'modelCallsUnknownSamples':sum('modelCalls' not in s['metadata'] for s in group),'knownOnlyToolCalls':sum(s['metadata'].get('toolCalls',0) for s in group),'toolCallsUnknownSamples':sum('toolCalls' not in s['metadata'] for s in group),'knownOnlyRetries':sum(s['metadata'].get('retries',0) for s in group),'retriesUnknownSamples':sum('retries' not in s['metadata'] for s in group),'usageUnknownCount':sum(s['metadata']['usageState']=='unknown' for s in group),'costState':'unknown'}
models=[s for s in rows if s['name']=='model'];tokens={'scope':'final model attempt spans only; not added to root aggregates','sampleCount':len(models),'knownAttempts':sum(s['metadata']['usageState']=='known' for s in models),'unknownAttempts':sum(s['metadata']['usageState']=='unknown' for s in models),'knownInputTokens':sum(s['metadata'].get('inputTokens',0) for s in models),'knownOutputTokens':sum(s['metadata'].get('outputTokens',0) for s in models),'cumulativeTokens':'unknown when any attempt usage absent','costState':'unknown','provider':'scripted HTTP double; no production benchmark'}
proof={'evidenceLevel':'real-Langfuse-authenticated-REST-after-real-PG-Medusa-Python-scripted-HTTP-provider','traceCount':len(traces),'storedSpanCount':len(rows),'parentChildVerified':True,'allowlistVerifiedAgainstCompleteStoredMetadata':True,'noTranscriptIdentityPreferenceCredentialRawException':True,'roles':['coordinator','product','support','advisor'],'replay':{'traceId':replay['traceId'],'originalTraceId':target['traceId'],'originalSpanId':target['spanId'],'storedMetadataLinkVerified':True,'nativeOTLPLinksPersisted':False,'pythonModelToolNotRedispatched':True},'successTraceId':success,'faults':[{'traceId':auth['traceId'],'primaryStage':'model','role':meta(auth)['role'],'code':'auth','committed':False,'runbook':'check provider config/auth locally; do not log key or force commit'},{'traceId':stale['traceId'],'primaryStage':'medusa.validation','role':'coordinator','code':'invalid_response','committed':False,'runbook':'refresh authorized policy snapshot; never force stale commit'}],'retry':{'traceId':retry['traceId'],'modelCalls':4,'toolCalls':1,'retries':1,'usageState':'unknown','committed':True},'metrics':root_samples,'tokens':tokens,'platformCostDefault':'Langfuse may display zero calculated cost for generic spans; this is not an authoritative cost estimate','costState':'unknown','spans':rows}
(OUT/'dashboard-acceptance.json').write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps({k:v for k,v in proof.items() if k!='spans'},indent=2))
