"""Read-only source evidence recovery. No networking, inference or raw-file edits."""
from pathlib import Path
import json,hashlib,statistics
ROOT=Path(__file__).resolve().parents[1]
def load(p):return json.loads(p.read_text())
def count(x):return type(x) is int and 0<=x<=9007199254740991
def journal(p):
 for i,line in enumerate(p.read_text().splitlines(),1):
  if not line.strip():continue
  yield i,json.loads(line)
selected=load(ROOT/'runs/final-v2/selected-outcomes.json')['rows'];trials=[];events=[]
for trial in selected:
 raw=ROOT/trial['rawJob'];dirs=list(raw.glob('*/agent/copperline'));assert len(dirs)==1
 entries=[]
 for p in sorted(dirs[0].glob('*.jsonl')):
  if p.name in ('trace.jsonl','residency.jsonl'):continue
  digest=hashlib.sha256(p.read_bytes()).hexdigest()
  for line,row in journal(p):
   if not isinstance(row,dict) or not isinstance(row.get('id'),str) or 'receipt' not in row:continue
   receipt=row['receipt'];native=row.get('nativeCounts') or {}
   if count(receipt.get('totalInputTokens')) and count(receipt.get('outputTokens')):
    inp,out=receipt['totalInputTokens'],receipt['outputTokens'];basis='recorded receipt counts'
   elif count(native.get('prompt')) and count(native.get('output')):
    inp,out=native['prompt'],native['output'];basis='recovered nativeCounts; original receipt retained unchanged'
   else:inp=out=None;basis='unknown'
   cached=native.get('cached')
   if not count(cached) and receipt.get('cacheAccountingKnown') is True:cached=receipt.get('cacheReadTokens')
   if not count(cached) or inp is None or cached>inp:cached=None
   entry={'id':row['id'],'status':row.get('status'),'category':row.get('category'),'originalReceiptStatus':receipt.get('status'),'inputTokens':inp,'outputTokens':out,'cachedInputTokens':cached,'basis':basis,'source':str(p.relative_to(ROOT)),'sourceLine':line,'sourceSha256':digest};entries.append(entry)
   events.append({'configuration':trial['configuration'],'taskId':trial['taskId'],'requestId':row['id'],'category':row.get('category'),'httpStatus':row.get('httpStatus'),'diagnosticKind':row.get('diagnosticKind'),'stage':row.get('stage'),'source':entry['source'],'sourceLine':line})
 assert len({e['id'] for e in entries})==len(entries)
 known=[e for e in entries if e['inputTokens'] is not None];recovered=[e for e in known if e['basis'].startswith('recovered')]
 trials.append({'configuration':trial['configuration'],'taskId':trial['taskId'],'originalAccountingComplete':trial['accountingComplete'],'recordedRequests':len(entries),'knownRecordedRequests':len(known),'unknownRecordedRequests':len(entries)-len(known),'recoveredRequests':len(recovered),'recordedJournalCountsFullyRecoverable':bool(entries) and len(known)==len(entries),'observedInputSubtotal':sum(e['inputTokens'] for e in known),'observedOutputSubtotal':sum(e['outputTokens'] for e in known),'newlyRecoveredInputSubtotal':sum(e['inputTokens'] for e in recovered),'newlyRecoveredOutputSubtotal':sum(e['outputTokens'] for e in recovered),'requestEvidence':entries})
report={'purpose':'Retrospective reconstruction from existing native data, not re-execution or replacement official accounting','allRecordedCountsDoesNotProveAllDispatchedRequestsCaptured':True,'inferenceRequests':0,'apiSpendUsd':0,'trials':trials}
(ROOT/'audit/original-usage-reconstruction.json').write_text(json.dumps(report,indent=2)+'\n')
(ROOT/'audit/original-prediction-observation-ledger.json').write_text(json.dumps({'window':'Selected original valid jobs only; earlier zero-inference infrastructure attempts retained separately','events':events,'P1':'No qualifying stale-credential incident established; full original window unresolved','P3':'No qualifying verified aggregate upstream quota established; full original window unresolved','whyNoAutomaticNegative':'Absent supporting category is not sufficient to prove absence where transport or server evidence is incomplete','inferenceRequests':0},indent=2)+'\n')
rows=['# Fast evidence recovery: no new evaluation','This report reconstructs existing data without modifying original metrics or raw journals. Counts recovered from nativeCounts are retrospective observations, not a regraded original receipt. A fully reconstructable recorded journal does not prove every dispatched request was captured; original end-to-end accounting flags are preserved.','| Config | Task | Recorded requests | Known after review | Recovered requests | Still unknown | Newly recovered input | Newly recovered output |','|---|---|---:|---:|---:|---:|---:|---:|']
for t in sorted(trials,key=lambda x:(x['configuration'],x['taskId'])):rows.append('| '+' | '.join(map(str,[t['configuration'],t['taskId'],t['recordedRequests'],t['knownRecordedRequests'],t['recoveredRequests'],t['unknownRecordedRequests'],t['newlyRecoveredInputSubtotal'],t['newlyRecoveredOutputSubtotal']]))+' |')
summary={'newlyRecoveredRequests':sum(t['recoveredRequests'] for t in trials),'newlyRecoveredInputTokens':sum(t['newlyRecoveredInputSubtotal'] for t in trials),'newlyRecoveredOutputTokens':sum(t['newlyRecoveredOutputSubtotal'] for t in trials),'stillUnknownRecordedRequests':sum(t['unknownRecordedRequests'] for t in trials)}
rows+=['## Recovery totals',json.dumps(summary,indent=2),'Evidence: audit/original-usage-reconstruction.json provides the exact file, line, SHA-256 and basis for each count. Unknown records remain unknown. No complete original cache rate is inferred from these input/output recoveries.','## Prediction review','audit/original-prediction-observation-ledger.json indexes retained request categories/statuses and their exact source locations. It strengthens inspection of the original evidence. It does not establish the required stale-invalid/fresh-valid credential sequence or verified aggregate upstream quota sequence. P2 remains positive; P1/P3 remain unresolved. No probabilities or scoring definitions are changed.']
# Existing controlled real-model run: measure observed cache use and switch costs.
p=ROOT/'reports/local-adaptive-smoke-20261211T125341Z/results/run/runtime/parent.jsonl';native=[d for _,d in journal(p) if d.get('receipt',{}).get('status')=='complete'];inp=sum(x['receipt']['totalInputTokens'] for x in native);cache_known=all(x['receipt'].get('cacheAccountingKnown') is True for x in native);cached=sum(x['receipt']['cacheReadTokens'] for x in native)
s=load(ROOT/'reports/local-adaptive-smoke-20261211T125341Z/summary.json')
control={'cohort':'Authored controlled real-model development; not shared held-out comparison','calls':len(native),'inputTokens':inp,'cachedInputTokens':cached if cache_known else None,'observedInputCacheReadRatio':cached/inp if inp and cache_known else None,'modelLoadSeconds':s['modelLoadSeconds'],'taskWallSeconds':s['wallSeconds'],'modelLoadFractionOfWall':s['modelLoadSeconds']/s['wallSeconds'],'switchTurnMedianSeconds':s['medianSwitchTurnSeconds'],'nonSwitchTurnMedianSeconds':s['medianNonSwitchTurnSeconds'],'source':str(p.relative_to(ROOT)),'sourceSha256':hashlib.sha256(p.read_bytes()).hexdigest(),'causalSavingsClaim':False}
(ROOT/'audit/existing-controlled-cache-switch-evidence.json').write_text(json.dumps(control,indent=2)+'\n')
rows+=['## Existing real switch/cache evidence',json.dumps(control,indent=2),'These are observed counts and timings from the already recorded controlled run, not new inference. Cache counts show reuse was observed, while the measured loading share shows switching overhead can dominate short tasks. Switch versus nonswitch medians are descriptive, not a matched causal comparison. No standalone effort-change or actual compaction cache experiment is manufactured.','## Financial interpretation','Actual local API fees remain zero. ECONOMICS-VALIDATION.md separately applies explicit illustrative rates to observed usage and calculates break-even. This supports arithmetic and measured-resource discussion, not a paid-bill savings claim. Hardware/electricity costs remain unmeasured.','## Independent calibration','No new SWE-rebench cohort was downloaded, inspected or executed during this deadline-limited recovery. That gap remains explicit. Existing authored development and offline tests are not relabeled as independent SWE-rebench evaluation.']
(ROOT/'FAST-EVIDENCE-RECOVERY.md').write_text('\n\n'.join(rows)+'\n')
print(json.dumps({'recovery':summary,'controlledCacheReadRatio':control['observedInputCacheReadRatio'],'modelLoadFraction':control['modelLoadFractionOfWall'],'inferenceRequests':0},indent=2))
