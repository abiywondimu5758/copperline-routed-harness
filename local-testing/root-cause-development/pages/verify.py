import sys,pathlib,importlib.util,copy,json
spec=importlib.util.spec_from_file_location('api',pathlib.Path(sys.argv[1])/'api.py');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);checks=0
assert [(x.name,x.value) for x in m.Order]==[('NATURAL',0),('RANKED',1),('RECENT',2)];checks+=1
for limit,expected,calls_expected in [(0,[],[]),(1,[0],[None]),(4,[0,1,2,3],[None,'b','c']),(20,list(range(7)),[None,'b','c','d'])]:
 pages={None:{'items':[0,1],'next':'b'},'b':{'items':[],'next':'c'},'c':{'items':[2,3],'next':'d'},'d':{'items':[4,5,6],'next':None}};before=copy.deepcopy(pages);calls=[]
 def provider(t):calls.append(t);return pages[t]
 assert m.collect(provider,limit)==expected;assert calls==calls_expected;assert pages==before;checks+=1
for limit in [-1,True,1.2,'2']:
 try:m.collect(lambda t: (_ for _ in ()).throw(AssertionError('provider called')),limit)
 except ValueError:pass
 else:raise AssertionError('invalid limit accepted')
 checks+=1
calls=[]
def cycle(t):calls.append(t);assert len(calls)<5;return {'items':[],'next':'same'}
try:m.collect(cycle,2)
except RuntimeError:pass
else:raise AssertionError('repeated token not rejected')
checks+=1
print(json.dumps({'status':'passed','checks':checks}))
