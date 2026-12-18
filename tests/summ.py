# python3 tests/summ.py file.jsonl: tables for the field tests (old: oc cold search, ow follow; new: nc anchor, nw track)
import sys,json,statistics as st
R=[json.loads(l) for l in open(sys.argv[1]) if l.startswith('{')];R=[r for r in R if not r.get('skip')]
def q(a,p):a=sorted(a);return a[min(len(a)-1,int(p*len(a)))] if a else float('nan')
print('n =',len(R))
for k,name in [('oc','alt: Suche'),('nc','neu: Anker'),('ow','alt: Verfolgen'),('nw','neu: Verfolgen')]:
  X=[r[k] for r in R if k in r]
  if not X:continue
  ok=[x for x in X if x['mean']<.5];side=[x['side'] for x in X if x.get('side') is not None]
  sure=[x for x in X if x['conf']>=.5];wrong=[x for x in sure if x['mean']>=.5]
  print(f"{name:16} richtig {len(ok)}/{len(X)}  sicher&falsch {len(wrong)}  Fehler Median {st.median([x['mean'] for x in X]):.3f} %  max Median {st.median([x['max'] for x in X]):.3f} %"
        +(f"  Seitenlinien Median {st.median(side):.3f} % / 90 % {q(side,.9):.3f} % (n={len(side)})" if side else '')+f"  Zeit {st.median([x.get('ms',0) for x in X]):.0f} ms")
# is the stated uncertainty right? true error of each derived line against 2 sigma
tot=ins=0
for r in R:
  x=r.get('nw');
  if not x or 'der' not in x or not x['der']:continue
  for id,s in x['der'].items():
    e=x['E'].get(id)
    if not e or e[1]:continue
    tot+=1;ins+= (e[2] if len(e)>2 else e[0])*6.4<=2*max(s,.3)
if tot:print(f'Unsicherheit stimmt (echter Fehler quer zur Linie <= 2 sigma): {ins}/{tot} = {ins/tot*100:.0f} %')
