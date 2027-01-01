from bvh import *; import os
def loc(c):
    P,G=load(c); R=G['Spine1']; o=(P['LeftArm']+P['RightArm'])/2; L=np.linalg.norm(P['LeftArm']-P['LeftForeArm'],axis=1)+np.linalg.norm(P['LeftForeArm']-P['LeftHand'],axis=1)
    f=lambda n:np.einsum('nji,nj->ni',R,P[n]-o)/np.median(L); return {n:f(n) for n in('LeftHand','RightHand','LeftForeArm','RightForeArm','LeftArm','RightArm')}  # x left, y up, z forward, arm length units
def best(name,clips,score,k=4,gap=30):
    r=[]
    for c in clips:
        try: q=loc(c)
        except Exception: continue
        s=score(q); s[:5]=-9
        for f in np.argsort(-s)[:400]: r.append((float(s[f]),c,int(f)))
    r.sort(reverse=True); out=[]
    for s,c,f in r:
        if all(c!=x[1] or abs(f-x[2])>gap for x in out): out.append((s,c,f))
        if len(out)>=k: break
    print(name,[(round(s,2),c,f) for s,c,f in out]); return out
allc=sorted(os.path.basename(x)[:-4] for d in os.listdir(D) for x in glob.glob(D+d+'/*.bvh')); bb=[c for c in allc if c.startswith(('102','06','124','15','33','13','14','49','118'))]
t=lambda a,v:-np.linalg.norm(a-np.array(v),axis=1)
if __name__=='__main__':
    L,R_='LeftHand','RightHand'
    best('pass beide vorn',['15_12','33_01','33_02','102_29','102_20','102_21','14_09','13_10'],lambda q:t(q[L],(.14,-.05,.95))+t(q[R_],(-.14,-.05,.95)))
    best('fangen',['15_12','33_01','33_02','13_10','14_07','14_08','14_09','102_20','102_21'],lambda q:t(q[L],(.18,.05,.62))+t(q[R_],(-.18,.1,.66)))
    best('ueberkopf beide',['13_10','14_07','14_08','14_09','15_12','33_01'],lambda q:t(q[L],(.15,.72,.35))+t(q[R_],(-.15,.72,.35)))
    best('sprung arme hoch',[c for c in bb if c.startswith(('118','13','14','124'))],lambda q:t(q[L],(.38,.15,.65))+t(q[R_],(-.38,.2,.62)))
    best('verteidigung breit',['102_%d'%i for i in range(22,29)],lambda q:t(q[L],(.85,-.05,.35))+t(q[R_],(-.85,.05,.35)),8)
    best('verteidigung eine hoch',['102_%d'%i for i in range(22,29)],lambda q:t(q[L],(.75,-.35,.35))+t(q[R_],(-.45,.15,.75)),5)
    best('lauf R vorn',['102_05','102_10','49_04','49_05'],lambda q:t(q[L],(.25,-.1,.5))+t(q[R_],(-.38,-.62,-.25)),5,10)
    best('einarm R hoch',['124_05','124_06','13_10','14_07','14_09'],lambda q:t(q[R_],(-.2,.9,.35))+.7*t(q[L],(.5,-.25,.45)),5)
