# python3 tests/summ-drop.py drop.jsonl: per left-out line, how far the computed line lies off (across the line, % of the width)
import sys,json,statistics as st
from collections import defaultdict
def q(a,p):a=sorted(a);return a[min(len(a)-1,int(p*len(a)))] if a else float('nan')
G=defaultdict(list)
for l in open(sys.argv[1]):
  if l.startswith('{'):r=json.loads(l);G[r['id']].append(r)
print('Linie | n | alt richtig | neu richtig | fehlende Linie alt Median/90 % | neu Median/90 % | innerhalb 2 sigma')
for id,R in G.items():
  def le(x):
    e=[v for k,v in x['E'].items() if k in (id,id+'-2')]
    return max(v[2] if len(v)>2 else v[0] for v in e) if e else None
  a=[v for v in (le(r['ow']) for r in R) if v is not None];b=[v for v in (le(r['nw']) for r in R) if v is not None]
  tot=ins=0
  for r in R:
    x=r['nw']
    for k,s in (x.get('der') or {}).items():
      if k in (id,id+'-2') and k in x['E'] and not x['E'][k][1]:tot+=1;ins+=x['E'][k][2]*6.4<=2*s
  print('%-20s %2d  %2d  %2d   %.3f/%.3f   %.3f/%.3f   %d/%d'%(id,len(R),sum(r['ow']['mean']<.5 for r in R),sum(r['nw']['mean']<.5 for r in R),st.median(a),q(a,.9),st.median(b),q(b,.9),ins,tot))
