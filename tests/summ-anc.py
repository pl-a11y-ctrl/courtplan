# python3 tests/summ-anc.py files...: the anchor alone (case anc): right, sure but wrong, time
import sys,json,statistics as st
for f in sys.argv[1:]:
  R=[json.loads(l) for l in open(f) if l.startswith('{')];R=[r for r in R if not r.get('skip')]
  if not R:print(f,'empty');continue
  X=[r['nc'] for r in R];ok=sum(x['mean']<.5 for x in X);sw=sum(x['conf']>=.5 and x['mean']>=.5 for x in X);miss=sum(x['conf']<.5 and x['mean']<.5 for x in X)
  hit=sum(any(q['e']<.5 for q in r['all']) for r in R)
  print(f"{f.split('/')[-1]:22} n={len(R):3} richtig {ok:3}  sicher&falsch {sw:2}  richtig aber unsicher {miss:2}  richtiger Kandidat dabei {hit:3}  Zeit Median {st.median(x['ms'] for x in X):.0f} ms")
