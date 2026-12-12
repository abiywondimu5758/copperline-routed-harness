#!/usr/bin/env python3
"""New authored tasks only. Serial local models, zero-charge API, independent checks."""
import os,json,pathlib,subprocess,urllib.request,time,datetime,shutil,statistics
R=pathlib.Path(__file__).resolve().parents[1]
import sys
sys.path.insert(0,str(R))
from copperline_harbor.privacy import private_settings,redact,scrub_tree
P=private_settings();op=urllib.request.build_opener(urllib.request.ProxyHandler({}))
def api(route,data=None):
 req=urllib.request.Request(P['hostMetadataBaseUrl'].removesuffix('/v1')+route,data=None if data is None else json.dumps(data).encode(),headers={'content-type':'application/json'})
 return json.load(op.open(req,timeout=30))
def run():
 stamp=datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%dT%H%M%SZ');root=R/'reports'/('root-cause-real-'+stamp);root.mkdir();summaries=[]
 for mi,model in enumerate(json.loads(os.environ.get('COPPERLINE_DEV_MODELS','["qwen3.8:27b","gpt-oss:20b"]'))):
  for case in ['dispatch','pages']:
   assert not api('/api/ps').get('models'),'Refuse inference while any model already resident'
   task=R/'local-testing/root-cause-development'/case;out=root/(str(mi)+'-'+case);work=out/'workspace';(work/'src').mkdir(parents=True);(work/'docs').mkdir();results=out/'results';results.mkdir();shutil.copytree(task/'src',work/'src',dirs_exist_ok=True);shutil.copy2(task/'requirements.txt',work/'docs/context.txt')
   common=['docker','run','--rm','--read-only','--cap-drop','ALL','--security-opt','no-new-privileges','--tmpfs','/tmp:rw,nosuid,size=128m','--mount',f'type=bind,source={R},target=/project,readonly']
   verify=common+['--network','none','--mount',f'type=bind,source={work},target=/workspace,readonly','--entrypoint','python3','copperline-pi-python:1.8.0',f'/project/local-testing/root-cause-development/{case}/verify.py','/workspace/src']
   seed=subprocess.run(verify,capture_output=True,text=True);(out/'seed-verifier.txt').write_text(seed.stdout+seed.stderr);assert seed.returncode==1 and 'AssertionError' in seed.stderr,'Seed verifier must execute and fail on a code assertion, not infrastructure'
   name='copperline-dev-'+stamp.lower()+'-'+str(mi)+'-'+case
   checks=json.dumps([{'command':'python3','args':[f'/project/local-testing/root-cause-development/{case}/verify.py','/workspace/src']}])
   command=common+['--name',name,'--mount',f'type=bind,source={work},target=/workspace','--mount',f'type=bind,source={results},target=/results','-e','COPPERLINE_OLLAMA_URL='+P['containerBaseUrl'],'-e','COPPERLINE_OLLAMA_HOST_BRIDGE=1','-e','COPPERLINE_OLLAMA_SEQUENTIAL=1','-e','COPPERLINE_LOCAL_QUALITY=1','-e','COPPERLINE_STRUCTURED_TOOLS=0','-e','COPPERLINE_LOCAL_PIN='+model,'-e','COPPERLINE_DEV_ACCEPTANCE_CHECKS='+checks,'--entrypoint','node','copperline-pi-python:1.8.0','/project/scripts/ollama-local-runtime.mjs','/workspace','src',f'/project/local-testing/root-cause-development/{case}/task.txt','/results/run']
   print(json.dumps({'starting':case,'model':model,'officialHeldout':False}),flush=True);started=time.monotonic();error=None;code=None
   try:
    with (out/'launcher.stdout').open('w') as stdout,(out/'launcher.stderr').open('w') as stderr:code=subprocess.run(command,stdout=stdout,stderr=stderr,timeout=660).returncode
   except subprocess.TimeoutExpired:error='development runtime exceeded660s';subprocess.run(['docker','stop','-t','10',name],capture_output=True)
   finally:
    ps=api('/api/ps');names=[m['name'] for m in ps.get('models',[])];assert all(n==model for n in names),'Unexpected model; do not unload unrelated model'
    if names:api('/api/generate',{'model':model,'keep_alive':0,'stream':False})
    for _ in range(30):
     after=api('/api/ps')
     if not after.get('models'):break
     time.sleep(1)
    assert not after.get('models'),'Unloading must complete before continuing'
   result=subprocess.run(verify,capture_output=True,text=True);(out/'external-verifier.txt').write_text(result.stdout+result.stderr)
   trace=results/'run/decisions.jsonl';events=[json.loads(l) for l in trace.read_text().splitlines()] if trace.exists() else []
   journals=list((results/'run/runtime').glob('*.jsonl'));receipts=[json.loads(l) for p in journals for l in p.read_text().splitlines() if l.strip()];delivered=[r for r in receipts if r.get('status')=='delivered']
   row={'case':case,'model':model,'externalTestsPassed':result.returncode==0,'externalVerifierOutput':result.stdout.strip(),'piExitCode':code,'runtimeError':error,'wallSeconds':time.monotonic()-started,'deliveredCalls':len(delivered),'inputTokens':sum((r.get('nativeCounts') or {}).get('prompt') or 0 for r in delivered),'outputTokens':sum((r.get('nativeCounts') or {}).get('output') or 0 for r in delivered),'allDeliveredUsageComplete':bool(delivered) and all(r['receipt']['status']=='complete' for r in delivered),'singleModelOnly':bool(delivered) and all(r['model']==model for r in delivered),'contextProjectionEvents':sum(e.get('kind')=='context_projection' for e in events),'contextStops':sum(e.get('kind')=='context_stop' for e in events),'verificationContinuations':sum(e.get('kind')=='verification_continuation' for e in events),'unloadedBeforeNext':True,'apiCashSpendUsd':0,'officialHeldout':False,'evidence':str(out.relative_to(R))};summaries.append(row);scrub_tree(out);(out/'summary.json').write_text(json.dumps(row,indent=2)+'\n');(root/'summary.json').write_text(json.dumps({'purpose':'root-cause analogues; propagation/lifecycle and interface+pagination; no held-out retries','apiCashSpendUsd':0,'hardwareElectricityCost':'not measured','rows':summaries},indent=2)+'\n');print(json.dumps(row),flush=True)
 print('DEVELOPMENT_MATRIX_FINISHED',flush=True)
try:run()
except Exception as e:print(redact(str(e)),flush=True);raise SystemExit(1)
