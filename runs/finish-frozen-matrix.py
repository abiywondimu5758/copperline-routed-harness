import os,asyncio,json,urllib.request,sys
from datetime import datetime,timezone
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from copperline_harbor.privacy import ROOT,redact,scrub_tree,private_settings
from copperline_harbor.runner import authorize,read,append,job_config,measure,main,rows
os.environ['COPPERLINE_PRIVATE_CONFIG']=str(ROOT.parents[2]/'private-copperline-connection/connection.json');os.environ['HARBOR_TELEMETRY']='0';os.environ['LITELLM_LOCAL_MODEL_COST_MAP']='True'
def verify_empty():
 s=private_settings();op=urllib.request.build_opener(urllib.request.ProxyHandler({}));ps=json.load(op.open(s['hostMetadataBaseUrl'].removesuffix('/v1')+'/api/ps',timeout=10));assert not ps.get('models'),'Residency must be empty'
async def replace():
 from harbor.job import Job
 from harbor.models.trial.config import TaskConfig
 plan=authorize(True,True);recorded=read(ROOT/'runs/final-v2/execution.json');assert recorded['repositoryCommit']==plan['repositoryCommit'] and recorded['parametersSha256']==plan['parametersSha256']
 task='copier-org__copier-2646';old=read(ROOT/f'runs/final-v2/Best-{task}.metrics.json');assert old['reward'] is None and not old['modelMix'] and old['agentWallSeconds'] is None
 verify_empty();out=ROOT/'runs/final-v2-best-setup-recovery';out.mkdir(exist_ok=False);lock=ROOT/'runs/.execution-lock';fd=os.open(lock,os.O_CREAT|os.O_EXCL|os.O_WRONLY,0o600);os.write(fd,str(os.getpid()).encode());os.close(fd)
 try:
  note={'configuration':'Best','taskId':task,'reason':'Original private-connection setup failure and subsequent desktop-update interruption both preceded agent execution/inference; retained in separate folders. Metadata and empty residency verified.','repositoryCommit':plan['repositoryCommit'],'parametersSha256':plan['parametersSha256'],'originalMetrics':f'runs/final-v2/Best-{task}.metrics.json','startedAt':datetime.now(timezone.utc).isoformat()};(out/'execution.json').write_text(json.dumps(note,indent=2)+'\n');append(out/'ledger.jsonl',{'event':'infrastructure_replacement_started',**note})
  name='Best-'+task;job=await Job.create(job_config('Best',TaskConfig(name='swe-rebench/'+task,ref=recorded['taskRefs'][task]),name,out));await job.run();scrub_tree(out/name);m,trace=measure(out/name,'Best',task);(out/(name+'.metrics.json')).write_text(json.dumps(m,indent=2)+'\n');dest=ROOT/'traces/final-v2-best-setup-recovery';dest.mkdir(exist_ok=True);(dest/(name+'.jsonl')).write_text(''.join(json.dumps(r)+'\n' for r in trace));append(out/'ledger.jsonl',{'event':'infrastructure_replacement_finished','configuration':'Best','taskId':task,'integrityComplete':m['integrityComplete'],'cleanup':m['cleanup'],'at':datetime.now(timezone.utc).isoformat()});print(json.dumps(m),flush=True);assert m.get('cleanup',{}).get('status')=='passed','Cleanup requires review';verify_empty()
 finally:scrub_tree(out);lock.unlink(missing_ok=True)
try:
 asyncio.run(replace())
 ledger=ROOT/'runs/final-v2/ledger.jsonl'
 for step in range(4):
  before=len(rows(ledger))
  try:main(['--execute','--authorize-heldout','--configuration','all','--ids-file','HELDOUT.md','--run-id','final-v2','--resume']);break
  except Exception as e:
   message=redact(str(e));print(message,flush=True)
   if not message.startswith('Accounting/verifier/cleanup incomplete'):raise
   history=rows(ledger);assert len(history)>before and history[-1].get('event')=='task_finished';m=read(ROOT/history[-1]['metrics']);assert m.get('cleanup',{}).get('status')=='passed','Cleanup requires review';verify_empty();append(ROOT/'runs/final-v2/continuation-audit.jsonl',{'event':'continued_after_preserved_incomplete_attempt','configuration':m['configuration'],'taskId':m['taskId'],'cleanupPassed':True,'emptyResidencyVerified':True,'noRetryOfStartedPair':True});print(json.dumps({'retained':m['taskId'],'reward':m['reward'],'continuedToNextPair':True}),flush=True)
 else:raise ValueError('Continuation safety bound reached')
 (ROOT/'runs/final-v2/driver-completed.json').write_text(json.dumps({'finishedAt':datetime.now(timezone.utc).isoformat(),'remainingPairsAttempted':True})+'\n')
except Exception as e:print(redact(str(e)),flush=True);raise SystemExit(1)
