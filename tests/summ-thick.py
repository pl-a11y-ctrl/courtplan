import json,sys,statistics as st
from collections import defaultdict
def load(f):
  G=defaultdict(list)
  for l in open(f):
    if l.startswith('{'):r=json.loads(l);G[json.dumps(r['v'])].append(r)
  return G
A=load(sys.argv[1]);B=load(sys.argv[2])
print('%-34s | alt richtig/med | vorher neu richtig/med | jetzt neu richtig/med/max-med'%'Variante')
for v in A:
  if v not in B:continue
  a=A[v];b=B.get(v,[])
  f=lambda R,k:(sum(r[k]['mean']<.5 for r in R),st.median(r[k]['mean'] for r in R))
  print('%-34s | %2d %.3f | %2d %.3f | %2d %.3f %.3f'%(v[:34],*f(a,'ow'),*f(a,'nw'),*f(b,'nw'),st.median(r['nw']['max'] for r in b)))
