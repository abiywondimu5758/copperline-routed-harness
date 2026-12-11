import json,sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT))
from copperline_harbor.privacy import audit,scrub_tree
if '--scrub' in sys.argv:print(json.dumps({'redactedFiles':scrub_tree(ROOT)}))
failures=audit(ROOT);print(json.dumps({'privacyAudit':'passed' if not failures else 'failed','findings':failures},indent=2));raise SystemExit(bool(failures))
