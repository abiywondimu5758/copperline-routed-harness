from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from copperline_harbor.runner import main
from copperline_harbor.privacy import redact
if __name__=='__main__':
 try:main()
 except Exception as error:print(redact(str(error)),file=sys.stderr);raise SystemExit(1)
