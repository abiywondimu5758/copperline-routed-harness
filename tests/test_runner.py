import unittest,json,copy,tempfile
from pathlib import Path
from unittest.mock import patch
from copperline_harbor import runner
from copperline_harbor.privacy import redact,audit,scrub_tree
class RunnerTests(unittest.TestCase):
 def test_plan_is_exactly_five_by_three_without_execution(self):
  p=runner.build_plan();self.assertFalse(p['executionEnabled']);self.assertEqual(len(p['pairs']),15)
  self.assertEqual({c:sum(x['configuration']==c for x in p['pairs']) for c in runner.CONFIGS},{'A':5,'B':5,'Best':5})
  self.assertEqual(p['paidSpendLimitUsd'],0);self.assertEqual(p['prediction']['commit'],runner.heldout()['predictionCommit'])
 def test_execute_refused_before_any_harbor_import_or_private_access(self):
  with patch.object(runner,'execute',side_effect=AssertionError('must not execute')):
   with self.assertRaisesRegex(ValueError,'not explicitly authorized'):runner.main(['--execute','--run-id','must-not-run'])
   with patch.object(runner,'build_plan',return_value={'eligibility':{'approved':False,'basis':None,'status':'awaiting-coordinator'}}):
    with self.assertRaisesRegex(ValueError,'Coordinator approval'):runner.authorize(True)
 def test_nonzero_or_parallel_configuration_refused(self):
  baseline=runner.parameters()
  for key,value in [('cashBudgetUsd',1),('concurrentTrials',2),('automaticRetries',1)]:
   bad=copy.deepcopy(baseline);bad[key]=value
   with patch.object(runner,'read',return_value=bad):
    with self.assertRaises(ValueError):runner.parameters()
 def test_summary_never_accepts_extra_or_duplicate_tasks(self):
  row={'configuration':'A','taskId':'one','passed':True,'paidApiCostUsd':0,'integrityComplete':True}
  with self.assertRaises(ValueError):runner.summarize([row,row],['one'],True)
  with self.assertRaises(ValueError):runner.summarize([{**row,'taskId':'extra'}],['one'],True)
  summary=runner.summarize([row],['one'],True);self.assertFalse(summary['complete']);self.assertEqual(summary['configurations']['B']['recordedTasks'],0)
 def test_zero_pass_cost_is_undefined(self):
  ms=[{'configuration':c,'taskId':'one','passed':False,'paidApiCostUsd':0,'integrityComplete':True} for c in runner.CONFIGS]
  s=runner.summarize(ms,['one'],True);self.assertTrue(s['complete']);self.assertIsNone(s['configurations']['A']['apiCostPerPassedTaskUsd'])
 def test_privacy_scrub_changes_identifiers_not_metrics(self):
  ip='.'.join(map(str,[100,64,0,5]));home='/'+'Users/'+'example-private'
  text=json.dumps({'endpoint':'http://'+ip+'/v1','path':home+'/task','tokens':123,'seconds':1.5})
  with tempfile.TemporaryDirectory() as d:
   p=Path(d)/'data.json';p.write_text(text);self.assertTrue(audit(Path(d)));scrub_tree(Path(d));self.assertFalse(audit(Path(d)))
   result=json.loads(p.read_text());self.assertEqual(result['tokens'],123);self.assertEqual(result['seconds'],1.5);self.assertNotIn(ip,p.read_text());self.assertNotIn(home,p.read_text())
if __name__=='__main__':unittest.main()

class BootstrapTests(unittest.IsolatedAsyncioTestCase):
 async def test_adapter_loads_nvm_for_each_fresh_shell(self):
  from unittest.mock import AsyncMock
  from copperline_harbor.evaluation import CopperlineEvaluationPi
  from harbor.agents.installed.pi import Pi
  instance=object.__new__(CopperlineEvaluationPi)
  with patch.object(Pi,'exec_as_agent',new_callable=AsyncMock) as execute:
   await instance.exec_as_agent(object(),'pi --version',env={'PUBLIC_TEST':'1'},cwd='/workspace')
   command=execute.call_args.kwargs['command']
   self.assertIn('nvm/nvm.sh',command);self.assertTrue(command.endswith('pi --version'));self.assertEqual(execute.call_args.kwargs['cwd'],'/workspace')

class FinalJournalTests(unittest.TestCase):
 def test_sealed_auxiliary_usage_overrides_partial_router_totals_and_detects_tampering(self):
  import hashlib
  with tempfile.TemporaryDirectory(dir=runner.ROOT/'reports') as directory:
   job=Path(directory);trial=job/'trial';logs=trial/'agent/copperline';logs.mkdir(parents=True)
   (trial/'result.json').write_text(json.dumps({'verifier_result':{'rewards':{'reward':0}}}))
   receipt=lambda ident,n:{'id':ident,'status':'delivered','model':'qwen3.8:27b','requestWallMs':1,'receipt':{'status':'complete','totalInputTokens':n,'outputTokens':2,'cacheReadTokens':0,'cacheAccountingKnown':True}}
   journal=logs/'parent.jsonl';journal.write_text('\n'.join(json.dumps(x) for x in [receipt('parent',10),receipt('maintenance',20)])+'\n')
   (logs/'trace.jsonl').write_text(json.dumps({'kind':'extension_loaded'})+'\n'+json.dumps({'kind':'task_receipt','accountingComplete':True,'inputTokens':10,'outputTokens':2})+'\n')
   (logs/'cleanup.json').write_text('{"status":"passed"}')
   (logs/'final-accounting.json').write_text(json.dumps({'requestIds':['parent','maintenance'],'inputTokens':30,'outputTokens':4,'cachedInputTokens':0,'accountingComplete':True,'journalSha256':{'parent.jsonl':hashlib.sha256(journal.read_bytes()).hexdigest()}}))
   m,_=runner.measure(job,'A','authored');self.assertTrue(m['accountingComplete']);self.assertEqual(m['inputTokens'],30)
   journal.write_text(journal.read_text()+json.dumps(receipt('tampered',5))+'\n')
   with self.assertRaisesRegex(ValueError,'hash mismatch'):runner.measure(job,'A','authored')

class ReceiptValidationTests(unittest.TestCase):
 def test_complete_label_requires_real_disjoint_counts(self):
  valid={'status':'complete','totalInputTokens':10,'outputTokens':2,'cacheReadTokens':1}
  self.assertTrue(runner.valid_complete_receipt(valid))
  for bad in [{k:v for k,v in valid.items() if k!='outputTokens'},{**valid,'outputTokens':True},{**valid,'cacheReadTokens':11},{**valid,'totalInputTokens':-1}]:self.assertFalse(runner.valid_complete_receipt(bad))
