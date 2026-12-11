#!/usr/bin/env python3
"""Server-local inventory and tiny tool-loop smoke test. No hosted APIs."""
import argparse, datetime, json, pathlib, subprocess, time, urllib.request
MODELS=('qwen3.8:27b','gpt-oss:20b')
BASE='http://127.0.0.1:11434'
OPENER=urllib.request.build_opener(urllib.request.ProxyHandler({}))

def api(route, data=None):
    if route not in ('/api/version','/api/tags','/api/show','/api/chat','/api/generate','/api/ps'):
        raise ValueError('Endpoint not allowed')
    if data is not None and 'model' in data and data['model'] not in MODELS:
        raise ValueError('Model not allowed')
    request=urllib.request.Request(BASE+route,data=None if data is None else json.dumps(data).encode(),headers={'Content-Type':'application/json'})
    with OPENER.open(request,timeout=600) as response:
        return json.load(response)

def assert_local(entry, show):
    # Local file backing is mandatory. Refuse cloud descriptors or unknown formats.
    if entry.get('remote_host') or entry.get('remote_model') or show.get('remote_host') or show.get('remote_model'):
        raise ValueError('Cloud model descriptor refused')
    if entry.get('size',0)<=0 or not entry.get('digest'):
        raise ValueError('Missing downloaded model bytes or digest')
    if show.get('details',{}).get('format')!='gguf':
        raise ValueError('Expected GGUF local backend on the V100 server')
    caps=show.get('capabilities',[])
    if 'tools' not in caps:
        raise ValueError('Selected model does not advertise tools')

def inventory():
    tags=api('/api/tags'); entries={m['name']:m for m in tags.get('models',[])}
    checked={}
    for name in MODELS:
        if name not in entries:
            raise ValueError('Download missing: '+name)
        show=api('/api/show',{'model':name})
        assert_local(entries[name],show)
        checked[name]={'tag':entries[name],'show':show}
    return {'version':api('/api/version'),'models':checked}

def call(model,messages,tools=None,final=False):
    data={'model':model,'messages':messages,'stream':False,'keep_alive':0 if final else '5m',
          'options':{'num_ctx':16384,'num_predict':2048,'seed':42,'temperature':0}}
    if tools: data['tools']=tools
    start=time.monotonic(); response=api('/api/chat',data)
    return response, time.monotonic()-start

def smoke(model):
    tools=[{'type':'function','function':{'name':'add_numbers','description':'Add two integers. Use this tool to answer the question.',
           'parameters':{'type':'object','properties':{'a':{'type':'integer'},'b':{'type':'integer'}},'required':['a','b'],'additionalProperties':False}}}]
    messages=[{'role':'user','content':'Use add_numbers to add 4 and 5. After receiving the result, answer with only the number.'}]
    first,elapsed=call(model,messages,tools)
    calls=first.get('message',{}).get('tool_calls',[])
    valid=(first.get('done') is True and first.get('done_reason')=='stop' and len(calls)==1 and
           calls[0].get('function',{}).get('name')=='add_numbers' and
           calls[0].get('function',{}).get('arguments')=={'a':4,'b':5})
    result={'model':model,'first':first,'firstWallSeconds':elapsed,'validToolCall':valid,'passed':False}
    if not valid: return result
    # Execute only this fixed, verified arithmetic operation. No shell/file tools.
    messages += [first['message'],{'role':'tool','tool_name':'add_numbers','content':'9'}]
    second,elapsed=call(model,messages,tools,final=True)
    result.update(second=second,secondWallSeconds=elapsed,
        passed=(second.get('done') is True and second.get('done_reason')=='stop' and
                second.get('message',{}).get('content','').strip()=='9' and
                not second.get('message',{}).get('tool_calls')))
    return result

def main():
    parser=argparse.ArgumentParser(); parser.add_argument('mode',choices=['inventory','smoke']);parser.add_argument('--output',default='local-results')
    args=parser.parse_args(); stamp=datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%dT%H%M%S%fZ')
    target=pathlib.Path(args.output)/stamp; target.mkdir(parents=True,exist_ok=False)
    report={'purpose':'local non-heldout setup smoke, not SWE-rebench or official evaluation','apiEndpoint':BASE,
            'paidApiRequests':0,'serverElectricityCost':'not measured','contextTokens':16384,'outputTokenCap':2048,
            'thinking':'model default; exact response and model metadata recorded','inferenceConcurrency':1,'results':[]}
    try:
        report['inventory']=inventory()
        report['gpu']=subprocess.run(['nvidia-smi','--query-gpu=name,memory.total,memory.used,driver_version','--format=csv'],capture_output=True,text=True,check=True).stdout
        if args.mode=='smoke':
            for model in MODELS:
                try: report['results'].append(smoke(model))
                finally:
                    # Unload only the model this script used, including after a failed smoke.
                    api('/api/generate',{'model':model,'keep_alive':0,'stream':False})
        report['status']='passed' if args.mode=='inventory' or all(r['passed'] for r in report['results']) else 'failed'
    except Exception as error:
        report.update(status='failed',error=str(error))
    finally:
        (target/'report.json').write_text(json.dumps(report,indent=2)+'\n')
        print(json.dumps({'status':report['status'],'report':str(target/'report.json')},indent=2))
    return 0 if report['status']=='passed' else 1
if __name__=='__main__': raise SystemExit(main())
