import json
from pathlib import Path
out=Path(__file__).resolve().parent;p=out/'dashboard_acceptance.py';ns={'__file__':str(p),'__name__':'__main__'}
try:exec(compile(p.read_text(),str(p),'exec'),ns)
except AssertionError as e:
 expected=ns['attrs'](ns['original']);actual=ns['m']['attributes'];keys=set(actual)|set(expected)
 delta=[]
 for k in sorted(keys):
  a,b=actual.get(k),expected.get(k)
  if a!=b:
   row={'key':k,'actualType':type(a).__name__,'expectedType':type(b).__name__,'actualPresent':k in actual,'expectedPresent':k in expected}
   if isinstance(a,(int,float)) and isinstance(b,(int,float)):row.update(actual=a,expected=b,delta=a-b)
   delta.append(row)
 receipt={'failure':str(e),'span':ns['original']['name'],'traceId':ns['original']['traceId'],'differences':delta};(out/'dashboard-acceptance-diagnostic.json').write_text(json.dumps(receipt,indent=2)+'\n');print(json.dumps(receipt,indent=2))
