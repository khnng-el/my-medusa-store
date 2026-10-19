from pathlib import Path
import json,re
out=Path(__file__).resolve().parent;st=json.loads(Path((out/'langfuse-owned-path.txt').read_text().strip()).read_text());secrets=[v for k,v in st['env'].items() if k!='PL09_PROJECT'];roots=[out,out.parent/'restart-20261014-111110',out.parent/'langfuse-20261014-112000'];matches=[];files=0
for root in roots:
 for p in root.rglob('*'):
  if not p.is_file() or p.suffix not in {'.json','.jsonl','.log','.txt','.html','.md','.cjs','.py'}:continue
  files+=1;text=p.read_text(errors='replace')
  kinds=[]
  if any(v in text for v in secrets):kinds.append('generated credential literal')
  if re.search(r'\b(?:sk-lf-[0-9a-f]{48}|pk-lf-[0-9a-f]{32})\b',text):kinds.append('Langfuse credential shape')
  if re.search(r'\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b',text):kinds.append('JWT shape')
  if kinds:matches.append({'file':str(p.relative_to(root.parent)),'kinds':kinds})
receipt={'checkedFiles':files,'literalOrCredentialShapeMatches':matches,'screenshots':'reviewed authenticated metadata pages; no password/API-key form captured','scope':'generated current credentials + key/JWT shapes; not universal secret detector'};(out/'credential-artifact-audit.json').write_text(json.dumps(receipt,indent=2)+'\n');print(json.dumps(receipt,indent=2));assert not matches
