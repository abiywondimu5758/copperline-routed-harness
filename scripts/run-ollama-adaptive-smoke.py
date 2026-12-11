#!/usr/bin/env python3
"""Controlled local routing fault injection; never official held-out evaluation."""
import datetime,json,pathlib,statistics,subprocess,time,urllib.request,hashlib,os
R=pathlib.Path(__file__).resolve().parents[1]
PRIVATE=json.loads(pathlib.Path(os.environ['COPPERLINE_PRIVATE_CONFIG']).read_text())
OPENER=urllib.request.build_opener(urllib.request.ProxyHandler({}))
def api(route,data=None):
 req=urllib.request.Request(PRIVATE['hostMetadataBaseUrl'].removesuffix('/v1')+route,data=None if data is None else json.dumps(data).encode(),headers={'Content-Type':'application/json'})
 with OPENER.open(req,timeout=30) as response:return json.load(response)
def rows(p):return [json.loads(l) for l in p.read_text().splitlines() if l.strip()] if p.exists() else []
def main():
 stamp=datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%dT%H%M%SZ');root=R/'reports'/('local-adaptive-smoke-'+stamp);root.mkdir();workspace=root/'workspace';(workspace/'docs').mkdir(parents=True);results=root/'results';results.mkdir()
 before=api('/api/ps');(root/'models-before.json').write_text(json.dumps(before,indent=2));assert not before.get('models'),'Refusing to disturb an existing resident model'
 docker=['docker','run','--rm','--read-only','--cap-drop','ALL','--security-opt','no-new-privileges','--tmpfs','/tmp:rw,nosuid,size=128m'];source=['--mount',f'type=bind,source={R},target=/project,readonly']
 command=docker+source+['--mount',f'type=bind,source={workspace},target=/workspace','--mount',f'type=bind,source={results},target=/results','-e','COPPERLINE_OLLAMA_URL='+PRIVATE['containerBaseUrl'],'-e','COPPERLINE_OLLAMA_HOST_BRIDGE=1','-e','COPPERLINE_OLLAMA_SEQUENTIAL=1','-e','COPPERLINE_LOCAL_ADAPTIVE_SMOKE=1','--entrypoint','node','copperline-pi:1.8.0','/project/scripts/ollama-local-runtime.mjs','/workspace','docs','/project/local-testing/adaptive-smoke/task.txt','/results/run']
 print('Starting adaptive development smoke with verified unload before each model change',flush=True);print('Evidence:',root,flush=True)
 started=time.monotonic();code=None;error=None
 try:
  with (root/'launcher.stdout').open('w') as out,(root/'launcher.stderr').open('w') as err:
   code=subprocess.run(command,stdout=out,stderr=err,timeout=720).returncode
 except Exception as e:error=str(e)
 finally:
  after=api('/api/ps');(root/'models-after.json').write_text(json.dumps(after,indent=2))
  # Runtime owns and releases models. Do not unload an unexpected external model here.
 wall=time.monotonic()-started
 verify=docker+['--network','none']+source+['--mount',f'type=bind,source={workspace},target=/workspace,readonly','--entrypoint','node','copperline-pi:1.8.0','/project/local-testing/adaptive-smoke/verify.mjs','/workspace']
 v=subprocess.run(verify,capture_output=True,text=True);(root/'verifier.json').write_text(v.stdout or json.dumps({'status':'failed','stderr':v.stderr}))
 trace=rows(results/'run/decisions.jsonl');decisions=[r for r in trace if r.get('kind')=='decision'];events=rows(results/'run/pi-events.jsonl');residency=rows(results/'run/residency.jsonl');receipts=rows(results/'run/runtime/parent.jsonl');delivered=[r for r in receipts if r.get('status')=='delivered'];tools=[e for e in events if e.get('type')=='tool_execution_end'];parent=next((r for r in reversed(trace) if r.get('kind')=='task_receipt'),None)
 transitions=[{'decision':d['id'],'from':d['previous'],'to':d['model'],'rule':d['rule'],'signals':d['signals'],'latencyMs':d.get('latencyMs')} for d in decisions if d['previous']!=d['model']]
 sequence=[(d['previous'],d['model']) for d in decisions if d['previous']!=d['model']]
 outstanding=None;ordered=True;generations=[]
 for e in residency:
  if e['kind']=='generation_start':
   if outstanding and outstanding!=e['model']:ordered=False
   outstanding=e['model'];generations.append(e['model'])
  elif e['kind']=='model_unload_verified':
   if outstanding==e['model']:outstanding=None
  if e.get('models') is not None and len(e['models'])>1:ordered=False
 checks={'independentFiles':v.returncode==0,'piExitedSuccessfully':code==0,'bothModelsUsed':set(r.get('model') for r in delivered)=={'qwen3.8:27b','gpt-oss:20b'},'routingEnabled':bool(decisions) and all(d['rule']!='routing_off' for d in decisions),'stepDownUpDown':sequence==[('frontier','economy'),('economy','frontier'),('frontier','economy')],'twoIntentionalToolErrors':sum(t.get('isError') is True for t in tools)==2,'allNineToolActions':len(tools)==9,'noInferenceErrors':bool(delivered) and len(delivered)==len(receipts),'completeAccounting':parent is not None and parent.get('accountingComplete') is True,'unloadVerifiedBeforeNextModel':ordered and len(generations)==len(delivered),'atMostOneResidentAtEverySnapshot':all(len(e.get('models',[]))<=1 for e in residency),'finalModelsUnloaded':not after.get('models')}
 speeds=[r['nativeCounts']['output']/(r['evalDurationNs']/1e9) for r in delivered if r.get('evalDurationNs',0)>0]
 summary={'status':'passed' if all(checks.values()) else 'failed','purpose':'controlled authored development fault injection, not heldout or coding benchmark','apiCashSpendUsd':0,'hardwareElectricityCost':'not measured','heldoutTasks':0,'wallSeconds':wall,'piExitCode':code,'runtimeError':error,'checks':checks,'transitions':transitions,'modelCallSequence':generations,'modelMix':{m:sum(r.get('model')==m for r in delivered) for m in ['qwen3.8:27b','gpt-oss:20b']},'calls':len(delivered),'inputTokens':sum(r['nativeCounts']['prompt'] for r in delivered),'outputTokens':sum(r['nativeCounts']['output'] for r in delivered),'medianPiTurnSeconds':statistics.median(d['latencyMs']/1000 for d in decisions if d.get('latencyMs') is not None) if decisions else None,'medianNativeGenerationTokensPerSecond':statistics.median(speeds) if speeds else None,'modelLoadSeconds':sum((r.get('loadDurationNs') or 0)/1e9 for r in delivered),'residencyPreparationSeconds':sum((r.get('residencyPreparationMs') or 0)/1000 for r in delivered),'toolResults':[{'tool':t.get('toolName'),'isError':t.get('isError')} for t in tools],'parentReceipt':parent,'sourceSha256':{str(p.relative_to(R)):hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted((R/'src').glob('*')) if p.is_file()},'evidenceDirectory':str(root)}
 (root/'summary.json').write_text(json.dumps(summary,indent=2)+'\n');print(json.dumps(summary,indent=2),flush=True)
 return 0 if summary['status']=='passed' else 1
if __name__=='__main__':raise SystemExit(main())
