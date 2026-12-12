#!/usr/bin/env python3
"""Offline grader-discoverability and evidence check. Never runs inference."""
from pathlib import Path
import argparse,hashlib,json,re,subprocess,sys
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
from copperline_harbor.privacy import audit

def verify(commit=None):
 errors=[]
 required=['src/extension.js','src/router.js','src/subtask-executor.js','policy.json','README.md','POLICY.md','DESIGN.md','HELDOUT.md','RESULTS.md','PREDICTIONS.md','FAILURES.md','CLAIMS.md','KNOWN_GAPS.md','MEMO.md','GRADER-GUIDE.md','INTERVIEW-DECISIONS.md','CONTRIBUTIONS.md','PORTAL-SUBMISSION-CHECKLIST.md']
 for name in required:
  if not (ROOT/name).is_file():errors.append('Required root-relative file missing: '+name)
 for name in ['README.md','GRADER-GUIDE.md','INTERVIEW-DECISIONS.md','PORTAL-SUBMISSION-CHECKLIST.md']:
  if not (ROOT/name).exists():continue
  for target in re.findall(r'\]\(([^)]+)\)',(ROOT/name).read_text()):
   if '://' in target or target.startswith('#'):continue
   target=target.split('#')[0]
   if not (ROOT/target).exists():errors.append('Broken evidence link in '+name+': '+target)
 selected=json.loads((ROOT/'runs/final-v2/selected-outcomes.json').read_text())['rows']
 ids=json.loads((ROOT/'evaluation/heldout-manifest.json').read_text())['taskIds']
 pairs={(x['configuration'],x['taskId']) for x in selected}
 if len(selected)!=15 or pairs!={(c,t) for c in ['A','B','Best'] for t in ids}:errors.append('Original matrix must contain every exact A/B/Best pair once')
 for x in selected:
  if not (ROOT/x['rawJob']).is_dir():errors.append('Missing raw job '+x['rawJob'])
 prediction_commit=json.loads((ROOT/'evaluation/heldout-manifest.json').read_text())['predictionCommit']
 try:
  for name in ['PREDICTIONS.md','evaluation/predictions.json','HELDOUT.md']:
   original=subprocess.check_output(['git','show',prediction_commit+':'+name],cwd=ROOT,stderr=subprocess.DEVNULL)
   if original!=(ROOT/name).read_bytes():errors.append('Pre-run bytes changed: '+name)
  if commit:
   subprocess.run(['git','merge-base','--is-ancestor',prediction_commit,commit],cwd=ROOT,check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
   for name in required:
    subprocess.run(['git','cat-file','-e',commit+':'+name],cwd=ROOT,check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
 except subprocess.CalledProcessError:errors.append('Git commit lacks required root source/docs or prediction ancestry')
 check=json.loads((ROOT/'reports/final-release-check.json').read_text());omitted=set(check.get('intentionallyOmittedAuthFiles',[]))
 frozen=json.loads((ROOT/'runs/frozen-evidence-sha256.json').read_text())
 for name,digest in frozen.items():
  p=ROOT/name
  if not p.exists() and name in omitted and p.name=='auth.json':continue
  if not p.is_file() or hashlib.sha256(p.read_bytes()).hexdigest()!=digest:errors.append('Original frozen evidence mismatch: '+name)
 tracked=subprocess.check_output(['git','ls-files'],cwd=ROOT).decode().splitlines()
 vendored=[n for n in tracked if any(part in {'node_modules','vendor-review'} for part in Path(n).parts)]
 if vendored:errors.append('Unexpected vendored dependencies in Git tree')
 for finding in audit(ROOT):errors.append('Privacy finding: '+finding['file']+' ('+finding['kind']+')')
 return {'status':'failed' if errors else 'passed','checks':{'requiredRootPaths':len(required),'exactOriginalPairs':len(selected),'frozenEvidenceEntries':len(frozen),'privacyAuthOmissions':len(omitted),'predictionsUnchanged':not any('Pre-run' in x for x in errors),'requestedCommit':commit,'inferenceRequests':0,'paidApiSpendUsd':0},'errors':errors}
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--commit');args=p.parse_args()
 result=verify(args.commit);print(json.dumps(result,indent=2));raise SystemExit(result['status']!='passed')
