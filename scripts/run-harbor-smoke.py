"""Run only the authored zero-spend integration fixture. Never claims heldout results."""
import asyncio,json,os,sys,hashlib
from pathlib import Path
from datetime import datetime,timezone
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT))
os.environ['HARBOR_TELEMETRY']='0'
os.environ['LITELLM_LOCAL_MODEL_COST_MAP']='True'
from harbor.job import Job
from harbor.models.job.config import JobConfig
from harbor.models.trial.config import AgentConfig,TaskConfig,EnvironmentConfig
from importlib.metadata import version
async def main():
 if version('harbor')!='0.28.0':raise RuntimeError('Pinned Harbor0.28.0 required')
 cfg=JobConfig(job_name='copperline-smoke-'+datetime.now(timezone.utc).strftime('%Y%m%d-%H%M%S'),jobs_dir=ROOT/'reports/harbor-smoke',n_concurrent_trials=1,skip_credential_checks=True,agents=[AgentConfig(import_path='copperline_harbor.adapter:CopperlineFixturePi',model_name='offline/frontier',kwargs={'version':'1.8.0','skip_install':True})],tasks=[TaskConfig(path=ROOT/'harbor/smoke-task')],environment=EnvironmentConfig(type='docker',delete=True,extra_docker_compose=[ROOT/'harbor/smoke-task/environment/docker-compose.yaml']))
 print(json.dumps(cfg.model_dump(mode='json'),indent=2))
 job=await Job.create(cfg);await job.run()
 out=cfg.jobs_dir/cfg.job_name
 result=json.loads((out/'result.json').read_text())
 assert result['stats']['n_errored_trials']==0, 'Harbor reported errored trials; inspect raw logs'
 rewards=list(out.glob('*/verifier/reward.txt'))
 assert len(rewards)==1 and rewards[0].read_text().strip()=='1', 'Independent fixture verifier did not pass'
 trial=rewards[0].parents[1]; evidence=trial/'agent/copperline'
 rows=[json.loads(l) for l in (evidence/'trace.jsonl').read_text().splitlines()]
 assert any(r['kind']=='extension_loaded' for r in rows)
 assert any(r['kind']=='subtask_applied' for r in rows)
 calls=json.loads((evidence/'provider-calls.json').read_text())
 assert all(not c['parentHistoryLeaked'] for c in calls)
 assert any(c['caller'].startswith('child-') and c['model']=='economy' for c in calls)
 receipt=[r for r in rows if r['kind']=='task_receipt' and not r.get('childId')][-1]
 assert receipt['modelMix'].get('economy',0)>0 and receipt['modelMix'].get('frontier',0)>0
 assert receipt['inputTokens']==600 and receipt['outputTokens']==60, 'Parent receipt must account for parent AND child usage'
 net=json.loads((evidence/'network-verification.json').read_text());assert net['externalRoutes']==0
 manifest={str(p.relative_to(ROOT)):hashlib.sha256(p.read_bytes()).hexdigest() for p in (ROOT/'src').glob('*') if p.is_file()}
 summary={'status':'passed','kind':'actual Harbor local-fixture integration; not heldout results','harborVersion':version('harbor'),'piVersion':'1.8.0','adapter':'copperline_harbor.adapter:CopperlineFixturePi (subclasses upstream Pi)','job':str(out.relative_to(ROOT)),'verifierReward':1,'network':'Docker static network_mode:none; active addresses/routes checked','actualSpendUsd':0,'realInference':False,'sourceSha256':manifest,'extensionLoaded':True,'parentAndChildUsageReconciled':True,'rootReceipt':receipt}
 (ROOT/'reports/harbor-integration-verification.json').write_text(json.dumps(summary,indent=2)+'\n')
 print(json.dumps(summary,indent=2))
if __name__=='__main__':asyncio.run(main())
