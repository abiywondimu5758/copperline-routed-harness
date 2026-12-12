import sys,importlib.util,tempfile,pathlib,math,json
root=pathlib.Path(sys.argv[1]);checks=0
mods={}
for name in ['options','lease']:
 spec=importlib.util.spec_from_file_location(name,root/(name+'.py'));m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);mods[name]=m
f=mods['options'];l=mods['lease']
for config,overrides,expected in [({}, {},3000),({'deadline_ms':12},{},12),({'deadline_ms':12},{'deadline_ms':5},5),({'deadline_ms':12},{'deadline_ms':0},0)]:
 assert f.build_options(config,overrides)=={'deadline_ms':expected};checks+=1
 class Job:
  def __init__(self):self.calls=[]
  def open(self,**kw):self.calls.append(('open',kw))
  def forward(self,**kw):self.calls.append(('forward',kw));return 'done'
 j=Job();assert f.dispatch(j,config,overrides)=='done';assert j.calls==[('open',{'deadline_ms':expected}),('forward',{'deadline_ms':expected})];checks+=1
for value in [-1,True,float('nan'),float('inf'),'12']:
 try:f.build_options({'deadline_ms':value},{})
 except ValueError:pass
 else:raise AssertionError('invalid deadline accepted')
 checks+=1
with tempfile.TemporaryDirectory() as td:
 sibling=pathlib.Path(td)/'preexisting';sibling.mkdir()
 assert l.run_with_lease(td,lambda p: 42)==42;assert list(pathlib.Path(td).iterdir())==[sibling];checks+=1
 for error in [RuntimeError('operation failed'),KeyboardInterrupt('interrupted'),SystemExit(7)]:
  def operation(p):assert pathlib.Path(p).is_dir();raise error
  try:l.run_with_lease(td,operation)
  except BaseException as caught:assert caught is error
  else:raise AssertionError('exception swallowed')
  assert list(pathlib.Path(td).iterdir())==[sibling];checks+=1
 kept=l.run_with_lease(td,lambda p:p,keep=True);assert pathlib.Path(kept).is_dir() and sibling.is_dir();checks+=1
print(json.dumps({'status':'passed','checks':checks}))
