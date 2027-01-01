import numpy as np, re, glob, functools
D='/home/user/una-dinosauria/cmu-mocap/data/'
def Rx(a,ax):
    c,s=np.cos(a),np.sin(a); o,z=np.ones_like(c),np.zeros_like(c)
    M={'X':[[o,z,z],[z,c,-s],[z,s,c]],'Y':[[c,z,s],[z,o,z],[-s,z,c]],'Z':[[c,-s,z],[s,c,z],[z,z,o]]}[ax]; return np.moveaxis(np.array(M),(0,1),(-2,-1))
@functools.lru_cache(None)
def load(clip):
    L=open(f'{D}{int(clip.split("_")[0]):03d}/{clip}.bvh').read().split('\n'); J=[];st=[];i=0;ch=0
    while 'MOTION' not in L[i]:
        t=L[i].split(); i+=1
        if not t: continue
        if t[0] in('ROOT','JOINT'): J.append(dict(n=t[1],p=st[-1] if st else -1)); cur=len(J)-1
        elif t[0]=='End': cur=-2
        elif t[0]=='{': st.append(cur)
        elif t[0]=='}': st.pop()
        elif t[0]=='OFFSET' and st[-1]>=0: J[st[-1]]['o']=np.array(t[1:4],float)
        elif t[0]=='CHANNELS': J[st[-1]]['c']=(ch,t[2:]); ch+=int(t[1])
    A=np.array([l.split() for l in L[i+3:] if l.strip()],float); G={};P={}
    for k,j in enumerate(J):
        c0,c=j['c']; R=np.eye(3)[None].repeat(len(A),0); off=j['o'][None].repeat(len(A),0)
        for m,nm in enumerate(c):
            if nm.endswith('position'): off[:,'XYZ'.index(nm[0])]=A[:,c0+m]+(0)
            else: R=R@Rx(np.radians(A[:,c0+m]),nm[0])
        if j['p']<0: G[k],P[k]=R,off
        else: G[k]=G[j['p']]@R; P[k]=P[j['p']]+(G[j['p']]@off[...,None])[...,0]
    return {j['n']:P[k] for k,j in enumerate(J)},{j['n']:G[k] for k,j in enumerate(J)}
BONES=[('LeftUpLeg','LeftLeg'),('LeftLeg','LeftFoot'),('LeftFoot','LeftToeBase'),('RightUpLeg','RightLeg'),('RightLeg','RightFoot'),('RightFoot','RightToeBase'),('LeftUpLeg','RightUpLeg'),('Hips','Neck1'),('Neck1','Head'),('LeftArm','RightArm'),('LeftArm','LeftForeArm'),('LeftForeArm','LeftHand'),('RightArm','RightForeArm'),('RightForeArm','RightHand')]
def sheet(clip,out,n=24,a=0,b=None,front=True,cols=8,W=150):
    from PIL import Image,ImageDraw
    P,G=load(clip); N=len(P['Hips']); b=b or N; fr=np.linspace(max(1,a),b-1,n).astype(int); rows=-(-n//cols); im=Image.new('RGB',(cols*W,rows*W),'white'); d=ImageDraw.Draw(im)
    for q,f in enumerate(fr):
        x0,y0=(q%cols)*W,(q//cols)*W; h=P['Hips'][f]; l=P['LeftUpLeg'][f]-P['RightUpLeg'][f]; l=l*[1,0,1]; l/=np.linalg.norm(l); fw=np.cross(l,[0,1,0]); v=l*.85+fw*-.5 if front else fw; v=v/np.linalg.norm(v)
        pt=lambda n:(x0+W/2+(P[n][f]-h)@v*3.6,y0+W*.93-P[n][f][1]*3.6)
        for s,e in BONES: d.line([pt(s),pt(e)],fill='red' if 'Right' in s and 'Right' in e else 'blue' if 'Left' in s and 'Left' in e else 'black',width=3)
        x,y=pt('Head'); d.ellipse([x-5,y-10,x+5,y+2],outline='black'); d.text((x0+3,y0+2),str(f),fill='black'); d.rectangle([x0,y0,x0+W,y0+W],outline='#ccc')
    im.save(out); return im
