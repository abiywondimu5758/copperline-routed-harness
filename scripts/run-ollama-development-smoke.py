#!/usr/bin/env python3
"""One model per invocation. Authored local development only, never held-out."""
import argparse,datetime,json,pathlib,shutil,statistics,subprocess,time,urllib.request,os
R=pathlib.Path(__file__).resolve().parents[1]
MODELS={'qwen3.8:27b':'qwen','gpt-oss:20b':'gpt-oss'}
PRIVATE=json.loads(pathlib.Path(os.environ['COPPERLINE_PRIVATE_CONFIG']).read_text())
OPENER=urllib.request.build_opener(urllib.request.ProxyHandler({}))
def api(route,data=None):
 req=urllib.request.Request(PRIVATE['hostMetadataBaseUrl'].removesuffix('/v1')+route,data=None if data is None else json.dumps(data).encode(),headers={'Content-Type':'application/json'})
 with OPENER.open(req,timeout=30) as response:return json.load(response)
def main():
 p=argparse.ArgumentParser();p.add_argument('--model',choices=MODELS,required=True);args=p.parse_args()
 stamp=datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%dT%H%M%SZ')
 root=R/'reports'/('local-real-smoke-'+stamp+'-'+MODELS[args.model]);root.mkdir()
 workspace=root/'workspace';(workspace/'docs').mkdir(parents=True)
 shutil.copy2(R/'local-testing/sequential-smoke/seed.js',workspace/'docs/router-utils.js')
 (workspace/'package.json').write_text('{"type":"module"}\n')
 results=root/'results';results.mkdir()
 docker=['docker','run','--rm','--read-only','--cap-drop','ALL','--security-opt','no-new-privileges','--tmpfs','/tmp:rw,nosuid,size=128m']
 source=['--mount',f'type=bind,source={R},target=/project,readonly']
 verify=docker+['--network','none']+source+['--mount',f'type=bind,source={workspace},target=/workspace,readonly','--entrypoint','node','copperline-pi:1.8.0','/project/local-testing/sequential-smoke/verify.mjs','/workspace/docs/router-utils.js']
 seed=subprocess.run(verify,capture_output=True,text=True);(root/'seed-verifier.json').write_text(seed.stdout)
 assert seed.returncode!=0,'Seed must fail independent tests before inference'
 before=api('/api/ps');(root/'models-before.json').write_text(json.dumps(before,indent=2))
 assert not before.get('models'),'Server already has a resident model; stop to preserve one-model-only test'
 print('Starting single-model development smoke:',args.model,flush=True);print('Evidence:',root,flush=True)
 command=docker+source+['--mount',f'type=bind,source={workspace},target=/workspace','--mount',f'type=bind,source={results},target=/results',
 '-e','COPPERLINE_OLLAMA_URL='+PRIVATE['containerBaseUrl'],'-e','COPPERLINE_OLLAMA_HOST_BRIDGE=1','-e','COPPERLINE_LOCAL_PIN='+args.model,'-e','COPPERLINE_LOCAL_SMOKE=1',
 '--entrypoint','node','copperline-pi:1.8.0','/project/scripts/ollama-local-runtime.mjs','/workspace','docs','/project/local-testing/sequential-smoke/task.txt','/results/run']
 start=time.monotonic();runtime_error=None;code=None
 try:
  with (root/'launcher.stdout').open('w') as out,(root/'launcher.stderr').open('w') as err:
   try:code=subprocess.run(command,stdout=out,stderr=err,timeout=660).returncode
   except Exception as e:runtime_error=str(e)
 finally:
  # Empty prompt + keep_alive:0 is a model unload request, not generation.
  during=api('/api/ps');(root/'models-before-unload.json').write_text(json.dumps(during,indent=2))
  unload=api('/api/generate',{'model':args.model,'keep_alive':0,'stream':False});(root/'unload.json').write_text(json.dumps(unload,indent=2))
  for _ in range(30):
   after=api('/api/ps')
   if not after.get('models'):break
   time.sleep(1)
  (root/'models-after.json').write_text(json.dumps(after,indent=2))
 wall=time.monotonic()-start
 verification=subprocess.run(verify,capture_output=True,text=True);(root/'verifier.json').write_text(verification.stdout or json.dumps({'status':'failed','stderr':verification.stderr}))
 traces=[];trace=results/'run/decisions.jsonl'
 if trace.exists():traces=[json.loads(l) for l in trace.read_text().splitlines() if l.strip()]
 receipts=[]
 for f in (results/'run/runtime').glob('*.jsonl'):
  receipts.extend(json.loads(l) for l in f.read_text().splitlines() if l.strip())
 delivered=[r for r in receipts if r.get('status')=='delivered'];decisions=[r for r in traces if r.get('kind')=='decision'];subtasks=[r for r in traces if r.get('kind')=='subtask_end'];parent=next((r for r in reversed(traces) if r.get('kind')=='task_receipt' and not r.get('childId')),None)
 speeds=[r['nativeCounts']['output']/(r['evalDurationNs']/1e9) for r in delivered if r.get('evalDurationNs',0)>0]
 checks={'independentCodeTests':verification.returncode==0,'piExitedSuccessfully':code==0,'singleModelOnly':bool(delivered) and all(r.get('model')==args.model for r in delivered),'subtaskProposal':any(r.get('status')=='proposal_ready' for r in subtasks),'subtaskApplied':any(r.get('kind')=='subtask_applied' for r in traces),'parentAndChildReceipts':any(r.get('caller')=='parent' for r in delivered) and any(r.get('caller','').startswith('child-') for r in delivered),'routingPinned':bool(decisions) and all(r.get('rule')=='routing_off' for r in decisions),'accountingComplete':parent is not None and parent.get('accountingComplete') is True,'modelUnloadedBeforeNextRun':not after.get('models')}
 summary={'purpose':'authored development smoke; not official heldout','model':args.model,'status':'passed' if all(checks.values()) else 'failed','checks':checks,'apiCashSpendUsd':0,'hardwareElectricityCost':'not measured','heldoutTasks':0,'runtimeError':runtime_error,'piExitCode':code,'wallSecondsIncludingUnload':wall,'deliveredCalls':len(delivered),'failedCalls':len(receipts)-len(delivered),'parentCalls':sum(r['caller']=='parent' for r in delivered),'childCalls':sum(r['caller'].startswith('child-') for r in delivered),'inputTokens':sum(r['nativeCounts']['prompt'] for r in delivered),'outputTokens':sum(r['nativeCounts']['output'] for r in delivered),'medianCallWallSeconds':statistics.median(r['wallMs']/1000 for r in delivered) if delivered else None,'medianNativeGenerationTokensPerSecond':statistics.median(speeds) if speeds else None,'loadSeconds':sum((r.get('loadDurationNs') or 0)/1e9 for r in delivered),'cacheHitRate':None,'switches':sum(r.get('previous')!=r.get('model') for r in decisions),'parentReceipt':parent,'evidenceDirectory':str(root)}
 (root/'summary.json').write_text(json.dumps(summary,indent=2)+'\n');print(json.dumps(summary,indent=2),flush=True)
 return 0 if summary['status']=='passed' else 1
if __name__=='__main__':raise SystemExit(main())
