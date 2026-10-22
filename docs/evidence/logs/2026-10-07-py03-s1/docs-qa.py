from pathlib import Path
import re,json
root=Path('/Users/ngockhanh/Documents/my-medusa-store')
files=sorted((root/'docs').rglob('*.md'))+[root/'ROADMAP.md',root/'ai-evals/README.md',root/'apps/ai-service/README.md',root/'apps/ai-service/AGENTS.md']
broken=[]; links=0; whitespace=[]
for p in files:
 fenced=False
 for number,line in enumerate(p.read_text().splitlines(),1):
  if line.rstrip()!=line: whitespace.append([str(p.relative_to(root)),number])
  if line.lstrip().startswith('```'):
   fenced=not fenced; continue
  if fenced: continue
  for target in re.findall(r'\[[^\]]+\]\(([^)]+)\)',line):
   target=target.strip().strip('<>').split('#')[0]
   if not target or re.match(r'^[a-zA-Z][a-zA-Z0-9+.-]*:',target): continue
   links+=1
   q=Path(target) if target.startswith('/') else p.parent/target
   if not q.exists(): broken.append([str(p.relative_to(root)),number,target])
code=list((root/'apps/backend/src/lib/ai').rglob('*.ts'))+list((root/'apps/backend/integration-tests/ai-pipeline').rglob('*.ts'))
code += list((root/'apps/ai-service/src').rglob('*.py')) + list((root/'apps/ai-service/tests').rglob('*.py'))
for p in code:
 for number,line in enumerate(p.read_text().splitlines(),1):
  if line.rstrip()!=line: whitespace.append([str(p.relative_to(root)),number])
result={'markdownFiles':len(files),'localLinks':links,'brokenLinks':broken,'codeFilesWhitespaceChecked':len(code),'trailingWhitespace':whitespace}
print(json.dumps(result,ensure_ascii=False,indent=2))
assert not broken and not whitespace
