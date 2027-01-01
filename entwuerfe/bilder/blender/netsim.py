import numpy as np, os
RB=.121; RIM=.2286; H=3.05; M=12; ROWS=6; SUB=5
def build():
    P=[];idx={}; Ls=[.112,.098,.088,.080,.074,.070]; rt=[.222,.198,.172,.150,.134,.124,.120]; z=H-.012
    for r in range(ROWS+1):
        if r: d=2*rt[r]*np.sin(np.pi/M)/2; z-=np.sqrt(max(Ls[r-1]**2-d*d-(rt[r]-rt[r-1])**2,1e-4))
        for k in range(M): a=(k+.5*(r%2))*2*np.pi/M; idx[r,k]=len(P); P.append([rt[r]*np.cos(a),rt[r]*np.sin(a),z])
    nk=len(P); E=[];RL=[];chains=[]
    for r in range(1,ROWS+1):
        for k in range(M):
            for q in ((k,(k+1)) if r%2 else ((k-1),k)):
                a,b=idx[r-1,q%M],idx[r,k]; ch=[a]
                for j in range(1,SUB): ch.append(len(P)); P.append(list(np.array(P[a])*(1-j/SUB)+np.array(P[b])*j/SUB))
                ch.append(b); chains.append(ch); E+=list(zip(ch[:-1],ch[1:])); RL+=[Ls[r-1]/SUB]*SUB
    rows=np.concatenate([np.full(M,r) for r in range(ROWS+1)]); return np.array(P),np.array(E),np.array(RL),chains,nk,rows,np.array(rt)
def sim(ball=None,stop=None,T=2.0,P0=None):
    P,E,RL,chains,nk,rows,rt=build(); P=P if P0 is None else P0.copy(); n=len(P); w=np.full(n,1/(.055/n)); w[:M]=0; V=np.zeros((n,3)); i,j=E.T; deg=np.zeros(n); np.add.at(deg,i,1); np.add.at(deg,j,1)
    if ball is not None: b,bv=map(lambda q:np.array(q,float),ball); wb=1/.6
    dt=1/1500 if ball is not None else 1/400; it=60; g=np.array([0,0,-9.81]); Q=P.copy(); mx=0
    for s in range(int(T/dt)):
        V[w>0]+=g*dt; V*=(1-(.8 if ball is not None else 3)*dt); Q=P+V*dt; Q[:M]=P[:M]
        # knotted nylon keeps a slight taper: soft radial pull on the knots
        k=np.arange(M,nk); rr=np.linalg.norm(Q[k,:2],axis=1); tg=rt[rows[k]]; Q[k,:2]*=(1+.0035*(tg-rr)/np.maximum(rr,.02)*(1 if ball is not None else 3))[:,None]
        if ball is not None: bv=bv+g*dt; bq=b+bv*dt
        for _ in range(it):
            d=Q[j]-Q[i]; l=np.linalg.norm(d,axis=1)+1e-9; c=np.maximum(l-RL,0)            # cord: pulls, never pushes
            c=np.where(l<RL*.93,(l-RL*.93)*.3,c); ws=w[i]+w[j]; f=(c/l/np.maximum(ws,1e-9))[:,None]*d; D=np.zeros((n,3)); np.add.at(D,i,f*w[i][:,None]); np.add.at(D,j,-f*w[j][:,None]); Q+=D/deg[:,None]*1.35
            if ball is not None:
                d=Q-bq; l=np.linalg.norm(d,axis=1); m=(l<RB+.0035)&(w>0)
                if m.any():
                    nrm=d[m]/l[m][:,None]; c=RB+.0035-l[m]; Q[m]+=nrm*c[:,None]*(w[m]/(w[m]+wb))[:,None]; bq-=(nrm*c[:,None]*(wb/(w[m]+wb))[:,None]).sum(0)
        V=(Q-P)/dt; P=Q.copy()
        if ball is not None:
            bv=(bq-b)/dt; b=bq
            if b[2]<=stop: break
    l=np.linalg.norm(P[j]-P[i],axis=1); ov=(l/RL).max()
    info=dict(stretch=ov,length=H-P[:,2].min(),t=(s+1)*dt)
    if ball is not None: d=np.linalg.norm(P-b,axis=1); info.update(ball=b,v=bv,eindringen=min(0,(d.min()-RB)),kontakt=int((d<RB+.006).sum()))
    return P,chains,nk,(b if ball is not None else None),info
def get(kind):
    f=f'/tmp/claude-0/s/097238596700/scratchpad/out/net_{kind}.npy'
    if os.path.exists(f): return np.load(f,allow_pickle=True).item()
    P,c,nk,b,info=sim(T=2.5) if kind=='rest' else sim(ball=((0.012,.085,H+.20),(.05,-2.0,-4.9)),stop=H-.31,P0=get('rest')['P'])
    print(kind,info); r=dict(P=P,c=c,nk=nk,b=b); np.save(f,r,allow_pickle=True); return r
if __name__=='__main__':
    import sys; from PIL import Image,ImageDraw
    im=Image.new('RGB',(1200,600),'white'); d=ImageDraw.Draw(im)
    for q,(k,ax) in enumerate((('rest',0),('shot',1),('shot',0))):
        r=get(k); P=r['P']; X=lambda p:(200+q*400+p[ax]*700,60+(3.05-p[2])*900)
        if r['b'] is not None: x,y=X(r['b']); d.ellipse([x-RB*700,y-RB*900,x+RB*700,y+RB*900],fill='#f0a070')
        for c in r['c']: d.line([X(P[i]) for i in c],fill='black',width=2)
    im.save('/tmp/claude-0/s/097238596700/scratchpad/out/net.png')
