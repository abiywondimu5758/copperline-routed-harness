#!/usr/bin/env python3
"""Explicit post-development reruns, never original first-attempt evidence."""
import os,sys,json,asyncio,hashlib,urllib.request,argparse,re
from pathlib import Path
from datetime import datetime,timezone
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from copperline_harbor.privacy import ROOT,private_settings,redact,scrub_tree,audit
from copperline_harbor.runner import read,git,sha,append,rows,heldout,job_config,measure,summarize,verify_predictions

def now():return datetime.now(timezone.utc).isoformat()
def residency():
 s=private_settings();op=urllib.request.build_opener(urllib.request.ProxyHandler({}));return json.load(op.open(s['hostMetadataBaseUrl'].removesuffix('/v1')+'/api/ps',timeout=15))
def empty():
 if residency().get('models'):raise ValueError('Nonempty residency; refuse the next trial')
def config(c,task,name,out,params,fixture=False):
 cfg=job_config(c,task,name,out,fixture);cfg.agents[0].kwargs['parameters']=params;return cfg
async def run(args):
 from harbor.job import Job
 from harbor.models.trial.config import TaskConfig
 parameter_file=ROOT/'evaluation'/args.parameters_file
 if parameter_file.resolve().parent!=(ROOT/'evaluation').resolve():raise ValueError('Parameters must be a file in evaluation/')
 params=read(parameter_file)
 assert params['purpose']=='post-development rerun' and params['cashBudgetUsd']==0 and params['access']=='local-ollama-only'
 assert params['sequentialResidency'] and params['concurrentTrials']==1 and params['automaticRetries']==0
 if args.fixture:
  out=ROOT/'reports'/('post-development-fixture-'+datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%SZ'));out.mkdir();ms=[]
  for c in ['A','B','Best']:
   name='fixture-'+c;job=await Job.create(config(c,TaskConfig(path=ROOT/'harbor/smoke-task'),name,out,params,True));await job.run();scrub_tree(out/name);m,_=measure(out/name,c,'authored-post-development-fixture');ms.append(m);assert m['integrityComplete'] and m['passed']
  (ROOT/'reports'/((args.run_id or 'post-development')+'-fixture.json')).write_text(json.dumps({'status':'passed','realInference':False,'rows':ms},indent=2)+'\n');return
 if not args.execute:raise ValueError('Explicit --execute required')
 verify_predictions();assert read(ROOT/'evaluation/eligibility.json')['approved'] is True
 dirty=[line for line in git('status','--porcelain').splitlines() if not line[3:].startswith(('runs/','traces/'))]
 if dirty:raise ValueError('Commit reviewed source before post-development execution')
 if audit(ROOT):raise ValueError('Privacy audit failed')
 frozen=read(ROOT/'runs/frozen-evidence-sha256.json')
 export_check=ROOT/'reports/final-release-check.json'
 omitted_auth=set(read(export_check).get('intentionallyOmittedAuthFiles',[])) if export_check.exists() else set()
 def frozen_matches():
  return all((not (ROOT/n).exists() and n in omitted_auth and Path(n).name=='auth.json') or ((ROOT/n).is_file() and sha(ROOT/n)==digest) for n,digest in frozen.items())
 assert frozen_matches()
 if not args.run_id or not re.fullmatch(r'post-development-v[2-9][0-9]*',args.run_id):raise ValueError('Explicit new post-development-v2 or later round ID required')
 private_settings();empty();source=git('rev-parse','HEAD');original=read(ROOT/'runs/final-v2/execution.json');ids=heldout()['taskIds'];out=ROOT/'runs'/args.run_id;lock=ROOT/'runs/.execution-lock';fd=os.open(lock,os.O_CREAT|os.O_EXCL|os.O_WRONLY,0o600);os.write(fd,str(os.getpid()).encode());os.close(fd)
 try:
  if out.exists() and not args.resume:raise ValueError('Run exists; use explicit resume, never overwrite')
  out.mkdir(exist_ok=True);manifest=out/'execution.json';ledger=out/'ledger.jsonl'
  if manifest.exists():
   prior=read(manifest);assert prior['repositoryCommit']==source and prior['parametersSha256']==sha(parameter_file)
  else:
   previous={str(p.relative_to(ROOT)):sha(p) for top in ['runs','traces','reports'] for p in (ROOT/top).rglob('*') if p.is_file() and not p.is_relative_to(out) and not p.is_relative_to(ROOT/'traces'/args.run_id) and p.name not in ['.execution-lock',args.run_id+'-driver.log']}
   previous.update({p.name:sha(p) for p in ROOT.glob('*RESULTS*.md')})
   (out/'previous-results-sha256.json').write_text(json.dumps(previous,indent=2)+'\n')
   manifest.write_text(json.dumps({'label':'POST-DEVELOPMENT RERUNS; prior held-out exposure','roundId':args.run_id,'startedAt':now(),'repositoryCommit':source,'originalOutcomeCommit':'78b0cb4','previousRoundCommit':'09df0ef','parameters':params,'parametersSha256':sha(parameter_file),'taskRefs':original['taskRefs'],'inferenceSpendLimitUsd':0,'predictionScoring':'Original probabilities and original outcomes are unchanged. These are not new pre-registered first attempts.'},indent=2)+'\n')
  previous=read(out/'previous-results-sha256.json');assert all(sha(ROOT/n)==digest for n,digest in previous.items())
  started={(r['configuration'],r['taskId']) for r in rows(ledger) if r['event']=='task_started'}
  for c in ['A','B','Best']:
   for task in ids:
    if (c,task) in started:continue
    assert git('rev-parse','HEAD')==source;empty();append(ledger,{'event':'task_started','configuration':c,'taskId':task,'at':now(),'postDevelopment':True});name=c+'-'+task
    print(json.dumps({'starting':name,'label':'post-development rerun'}),flush=True)
    try:
     job=await Job.create(config(c,TaskConfig(name='swe-rebench/'+task,ref=original['taskRefs'][task]),name,out,params));await job.run();scrub_tree(out/name);m,trace=measure(out/name,c,task)
     m['evaluationLabel']=args.run_id+'; prior held-out exposure';(out/(name+'.metrics.json')).write_text(json.dumps(m,indent=2)+'\n');dest=ROOT/'traces'/args.run_id;dest.mkdir(exist_ok=True);(dest/(name+'.jsonl')).write_text(''.join(json.dumps(r)+'\n' for r in trace));append(ledger,{'event':'task_finished','configuration':c,'taskId':task,'at':now(),'reward':m['reward'],'accountingComplete':m['accountingComplete'],'cleanup':m['cleanup']});print(json.dumps(m),flush=True)
     if m.get('cleanup',{}).get('status')!='passed':raise ValueError('Cleanup incomplete: stop before next inference')
     empty()
    except Exception as error:
     scrub_tree(out/name);append(ledger,{'event':'task_error','configuration':c,'taskId':task,'at':now(),'message':redact(str(error)),'noAutomaticRetry':True});raise
  ms=[read(p) for p in out.glob('*.metrics.json')];summary=summarize(ms,ids,False);summary['evaluationLabel']=args.run_id+'; not original first-attempt evidence';(out/'metrics.json').write_text(json.dumps(summary,indent=2)+'\n');assert frozen_matches();assert all(sha(ROOT/n)==digest for n,digest in previous.items());print('POST_DEVELOPMENT_MATRIX_FINISHED',flush=True)
 finally:scrub_tree(out);lock.unlink(missing_ok=True)
p=argparse.ArgumentParser();p.add_argument('--execute',action='store_true');p.add_argument('--resume',action='store_true');p.add_argument('--fixture',action='store_true');p.add_argument('--run-id');p.add_argument('--parameters-file',default='post-development-configurations.json');args=p.parse_args();os.environ['HARBOR_TELEMETRY']='0';os.environ['LITELLM_LOCAL_MODEL_COST_MAP']='True'
try:asyncio.run(run(args))
except Exception as error:print(redact(str(error)),flush=True);raise SystemExit(1)
