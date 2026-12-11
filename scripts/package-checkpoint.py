from pathlib import Path
import json,hashlib,shutil,zipfile
R=Path(__file__).resolve().parents[1]
import sys
sys.path.insert(0,str(R))
from copperline_harbor.privacy import scrub_tree,audit
scrub_tree(R)
assert not audit(R), 'Privacy audit failed before packaging'
O=R.parents[1]/'outputs';D=O/'Copperline-Saturday-Executor-Harbor'
required=['PREDICTIONS.md','PRIVACY.md','RUNNER.md','FAILURES.md','HELDOUT.md','README.md','POLICY.md','DESIGN.md','KNOWN_GAPS.md','CLAIMS.md','package.json','policy.json','models.example.json','requirements-harbor.lock','Dockerfile.pi','.gitignore']
for name in required:
 D.mkdir(parents=True,exist_ok=True);shutil.copy2(R/name,D/name)
for name in ['src','tests','scripts','copperline_harbor','harbor','reports','evaluation','local-testing']:
 shutil.copytree(R/name,D/name,dirs_exist_ok=True,ignore=shutil.ignore_patterns('__pycache__','*.pyc'))
for name in ['subtask-e2e','harbor-integration-verification']:
 assert json.loads((D/'reports'/f'{name}.json').read_text())['status']=='passed'
h=json.loads((D/'reports/harbor-integration-verification.json').read_text())
for rel,digest in h['sourceSha256'].items():assert hashlib.sha256((D/rel).read_bytes()).hexdigest()==digest
assert 'fail 0' in (D/'reports/unit-tests.txt').read_text()
scrub_tree(D)
assert not audit(D), 'Privacy audit failed in export'
manifest={str(p.relative_to(D)):hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(D.rglob('*')) if p.is_file() and p.name!='manifest-sha256.json'}
(D/'manifest-sha256.json').write_text(json.dumps(manifest,indent=2)+'\n')
archive=O/'Copperline-Saturday-Executor-Harbor.zip'
with zipfile.ZipFile(archive,'w',zipfile.ZIP_DEFLATED) as z:
 for p in sorted(D.rglob('*')):
  if p.is_file():z.write(p,p.relative_to(D))
with zipfile.ZipFile(archive) as z:assert z.testzip() is None
print('Packaged',len(manifest),'source/evidence files;',archive.stat().st_size,'bytes')
print('Harbor job:',h['job']);print('Cash inference spend:0; no heldout results claimed')
