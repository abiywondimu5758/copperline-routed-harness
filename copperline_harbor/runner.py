"""Plan by default. Execution requires explicit approval and real pre-run Git provenance."""
from pathlib import Path
from datetime import datetime,timezone
import argparse,asyncio,hashlib,json,os,re,statistics,subprocess,sys
from copperline_harbor.privacy import ROOT,redact,scrub_tree,private_settings,audit
CONFIGS=('A','B','Best')
def read(path):return json.loads(Path(path).read_text())
def git(*args):return subprocess.check_output(['git',*args],cwd=ROOT,text=True).strip()
def sha(path):return hashlib.sha256(Path(path).read_bytes()).hexdigest()
def parameters():
 p=read(ROOT/'evaluation/configurations.json')
 if p['cashBudgetUsd']!=0 or p['concurrentTrials']!=1 or p['samples']!=1 or p['automaticRetries']!=0 or p['access']!='local-ollama-only' or p['sequentialResidency'] is not True:raise ValueError('Only zero-charge serialized local execution is implemented')
 if p['configurations']['A']['model']!='qwen3.8:27b' or p['configurations']['B']['model']!='gpt-oss:20b' or p['configurations']['Best']['engine'] not in ('signals','conservative'):raise ValueError('Unexpected evaluation pool/engine')
 if not (1024<=p['contextTokens']<=16384 and 1<=p['maxOutputTokens']<=2048 and 1<=p['maxRequestsPerTask']<=256 and 1<=p['taskTimeoutSeconds']<=3600):raise ValueError('Evaluation limits exceed implemented validated bounds')
 return p
def heldout():
 h=read(ROOT/'evaluation/heldout-manifest.json');ids=h['taskIds']
 if len(ids)!=5 or len(set(ids))!=5 or h['dataset']!='swe-rebench':raise ValueError('Exactly five shared SWE-rebench task IDs required')
 if hashlib.sha256(('\n'.join(ids)+'\n').encode()).hexdigest()!=h['idListSha256']:raise ValueError('Heldout ID list changed')
 if any(f'](https://hub.harborframework.com/tasks/swe-rebench/{i})' not in (ROOT/'HELDOUT.md').read_text() for i in ids):raise ValueError('HELDOUT.md differs from machine manifest')
 return h

def verify_predictions():
 h=heldout();commit=h['predictionCommit'];git('merge-base','--is-ancestor',commit,'HEAD')
 for name in ('PREDICTIONS.md','evaluation/predictions.json','HELDOUT.md'):
  blob=subprocess.check_output(['git','show',commit+':'+name],cwd=ROOT)
  if blob!=(ROOT/name).read_bytes():raise ValueError('Predictions changed since declared pre-run commit')
 original=json.loads(subprocess.check_output(['git','show',commit+':evaluation/heldout-manifest.json'],cwd=ROOT))
 if original['taskIds']!=h['taskIds'] or original['idListSha256']!=h['idListSha256']:raise ValueError('Shared heldout IDs changed since prediction commit')
 p=read(ROOT/'evaluation/predictions.json')
 if len(p['events'])!=3 or any(not 0<=e['probability']<=1 for e in p['events']):raise ValueError('Three bounded prediction probabilities required')
 return {'commit':commit,'committedAt':git('show','-s','--format=%cI',commit),'predictionFileSha256':sha(ROOT/'PREDICTIONS.md'),'predictionDataSha256':sha(ROOT/'evaluation/predictions.json')}

def build_plan():
 h=heldout();p=parameters();prediction=verify_predictions();eligibility=read(ROOT/'evaluation/eligibility.json')
 return {'purpose':'official matrix plan only; no task downloads or inference','executionEnabled':False,'paidSpendLimitUsd':0,'taskCount':5,'configurationCount':3,'pairs':[{'configuration':c,'taskId':i,'taskPackage':'swe-rebench/'+i} for c in CONFIGS for i in h['taskIds']], 'prediction':prediction,'repositoryCommit':git('rev-parse','HEAD'),'workingTreeClean':not bool(git('status','--porcelain')),'parameters':p,'policySha256':sha(ROOT/'policy.json'),'parametersSha256':sha(ROOT/'evaluation/configurations.json'),'eligibility':eligibility,'gates':['explicit --execute --authorize-heldout','coordinator eligibility approval with source','clean committed source and privacy audit','unchanged committed predictions','private connection file outside repository','exact task content hashes resolved once after authorization'],'officialRunsStarted':False}

def authorize(explicit,allow_generated_outputs=False):
 if not explicit:raise ValueError('Held-out execution was not explicitly authorized; plan only')
 plan=build_plan();eligibility=plan['eligibility']
 if eligibility.get('approved') is not True or not eligibility.get('basis') or eligibility.get('status')!='approved':raise ValueError('Coordinator approval for local providers/reference-price interpretation is still missing')
 dirty=git('status','--porcelain').splitlines()
 if allow_generated_outputs:dirty=[line for line in dirty if not line[3:].startswith(('runs/','traces/','RESULTS.md','FAILURES.md'))]
 if dirty:raise ValueError('Commit reviewed source before official execution')
 if audit(ROOT):raise ValueError('Privacy audit failed')
 private_settings();return plan

def append(path,event):
 with Path(path).open('a') as f:f.write(json.dumps(event)+'\n');f.flush();os.fsync(f.fileno())
def rows(path):return [json.loads(l) for l in Path(path).read_text().splitlines() if l.strip()] if Path(path).exists() else []
def seconds(section):
 if not section or not section.get('started_at') or not section.get('finished_at'):return None
 return (datetime.fromisoformat(section['finished_at'].replace('Z','+00:00'))-datetime.fromisoformat(section['started_at'].replace('Z','+00:00'))).total_seconds()
def valid_complete_receipt(receipt):
 if not isinstance(receipt,dict) or receipt.get('status')!='complete':return False
 keys=('totalInputTokens','outputTokens','cacheReadTokens')
 if any(type(receipt.get(k)) is not int or not 0<=receipt[k]<=9007199254740991 for k in keys):return False
 return receipt['cacheReadTokens']<=receipt['totalInputTokens']

def measure(job_dir,configuration,task_id):
 job_dir=Path(job_dir).resolve()
 candidates=list(Path(job_dir).glob('*/result.json'))
 if len(candidates)!=1:raise ValueError('Exactly one trial result required')
 result=read(candidates[0]);trial=candidates[0].parent;logs=trial/'agent/copperline';trace=rows(logs/'trace.jsonl');decisions=[r for r in trace if r.get('kind')=='decision'];receipts=[]
 for p in logs.glob('*.jsonl'):
  if p.name not in ('trace.jsonl','residency.jsonl'):receipts.extend(rows(p))
 delivered=[r for r in receipts if r.get('status')=='delivered'];ids=[r['id'] for r in delivered]
 if len(ids)!=len(set(ids)):raise ValueError('Duplicate raw usage receipts')
 final=next((r for r in reversed(trace) if r.get('kind')=='task_receipt' and not r.get('childId')),None)
 known=[r for r in receipts if valid_complete_receipt(r.get('receipt'))]
 totals={'inputTokens':sum(r['receipt'].get('totalInputTokens',0) for r in known),'outputTokens':sum(r['receipt'].get('outputTokens',0) for r in known),'cachedInputTokens':sum(r['receipt'].get('cacheReadTokens',0) for r in known)}
 accounting=bool(delivered) and len(delivered)==len(receipts) and all(valid_complete_receipt(r.get('receipt')) for r in delivered) and final is not None and final.get('accountingComplete') is True and final['inputTokens']==totals['inputTokens'] and final['outputTokens']==totals['outputTokens']
 final_path=logs/'final-accounting.json'
 if final_path.exists():
  sealed=read(final_path);journals={p.name:sha(p) for p in logs.glob('*.jsonl') if p.name not in ('trace.jsonl','residency.jsonl')}
  if sealed.get('journalSha256')!=journals:raise ValueError('Final gateway accounting journal hash mismatch')
  all_ids=[r.get('id') for r in receipts]
  if len(set(all_ids))!=len(all_ids) or None in all_ids:raise ValueError('Missing or duplicate raw request IDs')
  if set(sealed.get('requestIds',[]))!=set(all_ids) or any(sealed.get(k)!=v for k,v in totals.items()):raise ValueError('Final gateway accounting totals/IDs mismatch')
  accounting=bool(receipts) and len(known)==len(receipts) and sealed.get('accountingComplete') is True
 cache_known=accounting and all(r['receipt'].get('cacheAccountingKnown') is True for r in delivered)
 reward=(result.get('verifier_result') or {}).get('rewards',{}).get('reward');outcome_known=isinstance(reward,(int,float)) and reward in (0,1)
 cleanup=read(logs/'cleanup.json') if (logs/'cleanup.json').exists() else {'status':'missing'}
 integrity=accounting and outcome_known and cleanup.get('status')=='passed' and any(r.get('kind')=='extension_loaded' for r in trace)
 elapsed={'started_at':result.get('started_at'),'finished_at':result.get('finished_at')}
 latencies=[r.get('requestWallMs') for r in delivered];latency_known=all(isinstance(v,(int,float)) for v in latencies) and bool(latencies)
 mix={}
 for r in delivered:mix[r['model']]=mix.get(r['model'],0)+1
 physical=[r.get('model') for r in rows(logs/'residency.jsonl') if r.get('kind')=='generation_start']
 m={'configuration':configuration,'taskId':task_id,'integrityComplete':integrity,'reward':reward,'passed':reward==1 and result.get('exception_info') is None,'exceptionType':(result.get('exception_info') or {}).get('exception_type'),'accountingComplete':accounting,**totals,'uncachedInputTokens':totals['inputTokens']-totals['cachedInputTokens'] if cache_known else None,'cacheHitRate':totals['cachedInputTokens']/totals['inputTokens'] if cache_known and totals['inputTokens'] else None,'paidApiCostUsd':0 if accounting else None,'paidApiCostBreakdown':{'uncachedInput':0,'cachedInput':0,'cacheWrite':0,'output':0} if accounting else None,'priceBasis':'zero local API prices; hardware/electricity excluded','llmCallLatenciesMs':latencies if latency_known else [],'medianLlmCallSeconds':statistics.median(latencies)/1000 if latency_known else None,'taskWallSeconds':seconds(elapsed),'agentWallSeconds':seconds(result.get('agent_execution')),'switchCount':sum(d.get('previous')!=d.get('model') for d in decisions),'physicalModelSwitchCount':sum(a!=b for a,b in zip(physical,physical[1:])),'freshContextAssignments':sum(r.get('kind')=='subtask_dispatch' for r in trace),'modelMix':mix,'rawJob':str(Path(job_dir).relative_to(ROOT)),'cleanup':cleanup,'rawResultSha256':sha(candidates[0])}
 return m,trace

def summarize(measurements,task_ids,official):
 expected={(c,i) for c in CONFIGS for i in task_ids};actual=[(m['configuration'],m['taskId']) for m in measurements]
 if len(actual)!=len(set(actual)) or set(actual)-expected:raise ValueError('Duplicate or extra evaluation task/configuration')
 complete=set(actual)==expected and all(m['integrityComplete'] for m in measurements)
 configs={}
 for c in CONFIGS:
  ms=[m for m in measurements if m['configuration']==c];passed=sum(m['passed'] for m in ms);known=bool(ms) and all(m['paidApiCostUsd'] is not None for m in ms)
  latencies=[v for m in ms for v in m.get('llmCallLatenciesMs',[])]
  total_input=sum(m.get('inputTokens',0) for m in ms);cache_known=bool(ms) and all(m.get('cacheHitRate') is not None for m in ms)
  costs={k:sum((m.get('paidApiCostBreakdown') or {}).get(k,0) for m in ms) if known else None for k in ['uncachedInput','cachedInput','cacheWrite','output']}
  walls=[m['taskWallSeconds'] for m in ms if m.get('taskWallSeconds') is not None]
  configs[c]={'costBreakdownUsd':costs,'cacheHitRate':sum(m.get('cachedInputTokens',0) for m in ms)/total_input if cache_known and total_input else None,'medianLlmCallSeconds':statistics.median(latencies)/1000 if latencies else None,'medianTaskWallSeconds':statistics.median(walls) if walls else None,'switchCount':sum(m.get('switchCount',0) for m in ms),'physicalModelSwitchCount':sum(m.get('physicalModelSwitchCount',0) for m in ms),'passed':passed,'requiredTasks':len(task_ids),'recordedTasks':len(ms),'apiCostPerPassedTaskUsd':sum(m['paidApiCostUsd'] for m in ms)/passed if known and passed else None,'perTask':ms}
 return {'official':official,'complete':complete,'plannedPairs':len(expected),'recordedPairs':len(actual),'configurations':configs,'claims':'No ranking or savings conclusion without complete comparable heldout evidence'}

def job_config(configuration,task,job_name,jobs_dir,fixture=False):
 from harbor.models.job.config import JobConfig,RetryConfig
 from harbor.models.trial.config import AgentConfig,EnvironmentConfig
 p=parameters();model=p['configurations'][configuration].get('model',p['configurations']['Best']['initialModel'])
 env=EnvironmentConfig(type='docker',delete=True,extra_docker_compose=[ROOT/'harbor/smoke-task/environment/docker-compose.yaml'] if fixture else [])
 return JobConfig(job_name=job_name,jobs_dir=jobs_dir,n_samples=1,n_concurrent_trials=1,retry=RetryConfig(max_retries=0),skip_credential_checks=True,agents=[AgentConfig(import_path='copperline_harbor.evaluation:CopperlineEvaluationPi',model_name='copperline-local/'+model,override_timeout_sec=p['taskTimeoutSeconds'],kwargs={'version':'1.8.0','skip_install':fixture,'configuration':configuration,'parameters':p,'fixture':fixture})],tasks=[task],environment=env)

async def run_fixture():
 from importlib.metadata import version
 from harbor.job import Job
 from harbor.models.trial.config import TaskConfig
 if version('harbor')!='0.28.0':raise ValueError('Harbor 0.28.0 required')
 stamp=datetime.now(timezone.utc).strftime('%Y%m%d-%H%M%S');out=ROOT/'reports'/('harbor-matrix-fixture-'+stamp);out.mkdir();measurements=[]
 for c in CONFIGS:
  cfg=job_config(c,TaskConfig(path=ROOT/'harbor/smoke-task'),'fixture-'+c,out,True);job=await Job.create(cfg);await job.run();scrub_tree(out/('fixture-'+c));m,_=measure(out/('fixture-'+c),c,'authored-integration-fixture');measurements.append(m)
  assert m['passed'] and m['integrityComplete'],f'{c} fixture failed; retain evidence'
  expected={'qwen3.8:27b'} if c=='A' else {'gpt-oss:20b'} if c=='B' else {'qwen3.8:27b','gpt-oss:20b'}
  assert set(m['modelMix'])==expected,'Wrong model mix for configuration'
  trace=rows(next((out/('fixture-'+c)).glob('*/agent/copperline/trace.jsonl')))
  if c in ('A','B'):
   effort='high' if c=='A' else 'low';assert all(r['effort']==effort for r in trace if r.get('kind')=='decision'),'Baseline effort not honored'
 summary=summarize(measurements,['authored-integration-fixture'],False);summary.update(status='passed',realInference=False,network='all task containers network_mode:none',job=str(out.relative_to(ROOT)))
 scrub_tree(out);(ROOT/'reports/harbor-ab-best-fixture.json').write_text(json.dumps(summary,indent=2)+'\n');print(json.dumps({'status':'passed','matrix':'authored A/B/Best fixture only','realInference':False,'heldoutTasks':0},indent=2))

async def execute(plan,run_id,resume=False,configurations=CONFIGS):
 from importlib.metadata import version
 from harbor.job import Job
 from harbor.tasks.client import TaskClient
 from harbor.models.task.id import PackageTaskId
 from harbor.models.trial.config import TaskConfig
 if version('harbor')!='0.28.0':raise ValueError('Harbor 0.28.0 required')
 if not re.fullmatch(r'[a-zA-Z0-9_-]{1,80}',run_id):raise ValueError('Safe run ID required')
 out=ROOT/'runs'/run_id;lock=ROOT/'runs/.execution-lock';lock.parent.mkdir(exist_ok=True)
 try:fd=os.open(lock,os.O_CREAT|os.O_EXCL|os.O_WRONLY,0o600)
 except FileExistsError:raise ValueError('Another evaluation or unreconciled execution lock exists')
 try:
  os.write(fd,str(os.getpid()).encode());os.close(fd)
  if out.exists() and not resume:raise ValueError('Existing run ID; no silent overwrite or retry')
  out.mkdir(exist_ok=True);manifest=out/'execution.json';ledger=out/'ledger.jsonl'
  if resume:
   recorded=read(manifest)
   if recorded['repositoryCommit']!=plan['repositoryCommit'] or recorded['parametersSha256']!=plan['parametersSha256']:raise ValueError('Cannot resume with changed code or configuration')
  else:
   recorded={**plan,'executionEnabled':True,'startedAt':datetime.now(timezone.utc).isoformat(),'taskRefs':{}};manifest.write_text(json.dumps(recorded,indent=2)+'\n')
  # Resolve missing refs only after authorization; reuse recorded hashes on resume.
  client=TaskClient()
  for task_id in heldout()['taskIds']:
   if task_id in recorded['taskRefs']:continue
   result=(await client.download_tasks(task_ids=[PackageTaskId(org='swe-rebench',name=task_id)])).results[0]
   digest=(result.content_hash or '').removeprefix('sha256:')
   if not re.fullmatch('[a-f0-9]{64}',digest):raise ValueError('Immutable task content hash unavailable; refuse floating refs')
   recorded['taskRefs'][task_id]='sha256:'+digest
   manifest.write_text(json.dumps(recorded,indent=2)+'\n')
  history=rows(ledger);started={(e['configuration'],e['taskId']) for e in history if e['event']=='task_started'}
  for pair in plan['pairs']:
   c,i=pair['configuration'],pair['taskId']
   if c not in configurations:continue
   if (c,i) in started:continue # Never repeat an uncertain/failed first attempt silently.
   append(ledger,{'event':'task_started','configuration':c,'taskId':i,'at':datetime.now(timezone.utc).isoformat(),'predictionCommit':plan['prediction']['commit'],'repositoryCommit':plan['repositoryCommit']})
   name=c+'-'+i;cfg=job_config(c,TaskConfig(name='swe-rebench/'+i,ref=recorded['taskRefs'][i]),name,out)
   try:
    job=await Job.create(cfg);await job.run();scrub_tree(out/name);m,trace=measure(out/name,c,i)
   except Exception as error:
    append(ledger,{'event':'task_error','configuration':c,'taskId':i,'at':datetime.now(timezone.utc).isoformat(),'message':redact(str(error)),'firstAttemptRetained':True})
    if (out/name).exists():scrub_tree(out/name)
    raise
   metrics_path=out/(name+'.metrics.json');metrics_path.write_text(json.dumps(m,indent=2)+'\n')
   target=ROOT/'traces'/run_id;target.mkdir(parents=True,exist_ok=True);(target/(name+'.jsonl')).write_text(''.join(json.dumps(r)+'\n' for r in trace))
   append(ledger,{'event':'task_finished','configuration':c,'taskId':i,'at':datetime.now(timezone.utc).isoformat(),'integrityComplete':m['integrityComplete'],'metrics':str(metrics_path.relative_to(ROOT))})
   if not m['integrityComplete']:raise ValueError('Accounting/verifier/cleanup incomplete; first attempt retained, stop before more inference')
  ms=[read(p) for p in out.glob('*.metrics.json')];summary=summarize(ms,heldout()['taskIds'],True);(out/'metrics.json').write_text(json.dumps(summary,indent=2)+'\n')
  if summary['complete']:
   lines=['# Official held-out results','','Only the five shared tasks are included. API cost excludes electricity/hardware. Full per-task metrics and raw Harbor evidence: runs/'+run_id+'/metrics.json.','','| Configuration | Passed / 5 | API cost / pass | Cache-hit rate | Median LLM request (s) | Median task wall (s) | Logical / physical switches |','|---|---:|---:|---:|---:|---:|---:|']
   for c in CONFIGS:
    s=summary['configurations'][c];cost='undefined (zero passes)' if s['apiCostPerPassedTaskUsd'] is None else '$'+str(s['apiCostPerPassedTaskUsd']);lines.append(f"| {c} | {s['passed']}/5 | {cost} | {s['cacheHitRate']} | {s['medianLlmCallSeconds']} | {s['medianTaskWallSeconds']} | {s['switchCount']} / {s['physicalModelSwitchCount']} |")
   a={m['taskId']:m for m in ms if m['configuration']=='A'};worse=[m['taskId'] for m in ms if m['configuration']=='Best' and a[m['taskId']]['passed'] and not m['passed']]
   lines+=['','Best fails where A passes: '+(', '.join(worse) if worse else 'none in this matrix')+'.','Per-task metrics and category cost breakdowns are in the linked JSON. Logical switches are within-session model changes; physical switches also include fresh-child/parent handoffs. LLM request latency includes gateway verification and unload/load time, excluding task tool execution. Unknown values remain null.', '', '| Configuration | Uncached-input API cost | Cached-read API cost | Cache-write API cost | Output API cost |','|---|---:|---:|---:|---:|']
   for c in CONFIGS:
    costs=summary['configurations'][c]['costBreakdownUsd'];lines.append('| '+c+' | '+' | '.join(str(costs[k]) for k in ['uncachedInput','cachedInput','cacheWrite','output'])+' |')
   (ROOT/'RESULTS.md').write_text('\n'.join(lines)+'\n')
  scrub_tree(out);scrub_tree(ROOT/'traces');return summary
 finally:lock.unlink(missing_ok=True)

def main(argv=None):
 p=argparse.ArgumentParser();p.add_argument('--plan',action='store_true');p.add_argument('--fixture',action='store_true');p.add_argument('--execute',action='store_true');p.add_argument('--authorize-heldout',action='store_true');p.add_argument('--run-id');p.add_argument('--configuration',choices=['all','A','B','Best'],default='all');p.add_argument('--ids-file',default=str(ROOT/'HELDOUT.md'));p.add_argument('--resume',action='store_true');args=p.parse_args(argv)
 if Path(args.ids_file).resolve().read_bytes()!=(ROOT/'HELDOUT.md').read_bytes():raise ValueError('Only the unchanged shared HELDOUT.md list is accepted')
 os.environ['HARBOR_TELEMETRY']='0';os.environ['LITELLM_LOCAL_MODEL_COST_MAP']='True'
 if args.fixture:
  if args.execute or args.authorize_heldout:raise ValueError('Fixture mode cannot execute heldout tasks')
  return asyncio.run(run_fixture())
 if args.execute:
  plan=authorize(args.authorize_heldout,allow_generated_outputs=args.resume)
  if not args.run_id:raise ValueError('Explicit --run-id required')
  return asyncio.run(execute(plan,args.run_id,args.resume,CONFIGS if args.configuration=='all' else (args.configuration,)))
 if args.authorize_heldout or args.resume:raise ValueError('Execution options require --execute')
 plan=build_plan();plan['selectedConfigurations']=list(CONFIGS if args.configuration=='all' else (args.configuration,));print(json.dumps(plan,indent=2))
if __name__=='__main__':
 try:main()
 except Exception as error:print(redact(str(error)),file=sys.stderr);raise SystemExit(1)
