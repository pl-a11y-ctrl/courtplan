from gym import *
import bmesh,os
POSE=bool(os.environ.get('POSE'))
from mathutils import Quaternion
from mathutils.bvhtree import BVHTree
BL='/tmp/claude-0/s/097238596700/scratchpad/bodies.blend'
SKIN={'m1':'#7d4d33','m2':'#c98f70','m3':'#c69468','f1':'#d49c7c','f2':'#74472f','f3':'#cc9a72'}
HAIRM={'m1':.97,'m2':.9,'m3':.97,'f1':.93,'f2':.98,'f3':.96}
def V(r,f,u): return Vector((-r,-f,u))       # right, forward, up  (figure faces -y)
rng=np.random.default_rng(3)
def T(v): return Matrix.Translation(v)
def objmesh(name,v,f,m,sm=True):
    me=bpy.data.meshes.new(name); me.from_pydata([tuple(x) for x in v],[],[tuple(int(i) for i in q) for q in f]); o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o)
    if m: me.materials.append(m)
    if sm: smooth(o)
    return o
class Player:
    def __init__(s,key,kit='white',hair='short',shoe='#e9e9e4',brow=.7,mouth=0):
        with bpy.data.libraries.load(BL) as (a,b): b.objects=[key,key+'_rig']
        s.o,s.r=b.objects; s.key=key; s.kit=kit; s.hair=hair; s.shoe=shoe; s.toe={'L':0,'R':0}; s.out=[]
        for x in (s.o,s.r): bpy.context.collection.objects.link(x)
        k=s.o.data.shape_keys.key_blocks
        for n,v in {'eyebrows-left-down':brow,'eyebrows-right-down':brow,'eye-left-slit':.25,'eye-right-slit':.25,'mouth-compression':.25*(mouth==0),'mouth-open':mouth,'nose-left-dilatation':.4,'nose-right-dilatation':.4}.items():
            if 'x_'+n in k: k['x_'+n].value=v
        for m in s.o.modifiers: m.show_viewport=m.show_render=False
        up(); e=s.o.evaluated_get(bpy.context.evaluated_depsgraph_get()); s.rest=np.array([v.co for v in e.data.vertices]); s.o.hide_viewport=True
        s.B=s.r.pose.bones
        for b in s.B: b.rotation_mode='QUATERNION'
        s.J={b.name:b.head_local.copy() for b in s.r.data.bones}
        g={x.index:x.name for x in s.o.vertex_groups}; s.W=[{g[x.group]:x.weight for x in v.groups} for v in s.o.data.vertices]
        s.faces=[tuple(p.vertices) for p in s.o.data.polygons]
    # ---- posing
    def h(s,n): return s.B[n].head.copy()
    def rot(s,n,q):
        b=s.B[n]; h=b.head.copy(); b.matrix=T(h)@q.to_matrix().to_4x4()@T(-h)@b.matrix; up()
    def root(s,pos,pitch=0,yaw=0,roll=0):
        """hip centre (r,f,u); pitch>0 leans forward, yaw>0 turns left, roll>0 leans right"""
        q=Quaternion((0,0,1),math.radians(yaw))@Quaternion((1,0,0),math.radians(pitch))@Quaternion((0,1,0),math.radians(-roll))
        b=s.B['root']; c=(s.J['upperleg01.L']+s.J['upperleg01.R'])/2
        b.matrix=T(V(*pos))@q.to_matrix().to_4x4()@T(-c)@s.r.data.bones['root'].matrix_local; up()
    def spine(s,fwd=0,twist=0,side=0):
        for n in ('spine05','spine04','spine03','spine02','spine01'):
            up_=(s.B['spine01'].tail-s.B['spine05'].head).normalized(); lat=(s.h('upperarm01.L')-s.h('upperarm01.R')).normalized(); fr=lat.cross(up_)*-1
            fr=-fr if fr.dot(s.B[n].matrix.to_3x3()@s.r.data.bones[n].matrix_local.to_3x3().inverted()@Vector((0,-1,0)))<0 else fr
            s.rot(n,Quaternion(up_,math.radians(twist/5))@Quaternion(lat,math.radians(fwd/5))@Quaternion(fr,math.radians(side/5)))
    def look(s,target,k=1):
        for n,w in (('neck01',.25),('neck02',.35),('head',1)):
            R0=s.B['head'].matrix.to_3x3()@s.r.data.bones['head'].matrix_local.to_3x3().inverted()
            f=(V(*target)-s.B['head'].head-Vector((0,0,.05))).normalized(); x=f.cross(Vector((0,0,1))).normalized()   # figure's right
            D=Matrix((-x,-f,x.cross(f))).transposed()
            q=(D@R0.inverted()).to_quaternion(); s.rot(n,Quaternion().slerp(q,w*k))
    def ik(s,up1,up2,lo,end,target,pole,front):
        a=s.h(up1); l1=(s.h(lo)-a).length; l2=(s.h(end)-s.h(lo)).length; t=Vector(target); d=t-a; D=min(d.length,(l1+l2)*.997); u=d.normalized()
        p=Vector(pole); p=(p-u*p.dot(u)).normalized(); c=(l1*l1+D*D-l2*l2)/(2*l1*D); k=a+u*(l1*c)+p*(l1*math.sqrt(max(0,1-c*c)))
        s.rot(up1,(s.h(lo)-a).rotation_difference(k-a))
        ax=(k-a).normalized(); cur=s.B[up1].matrix.to_3x3()@s.r.data.bones[up1].matrix_local.to_3x3().inverted()@Vector(front)
        w=(k-a-(a+u*D-k)).normalized(); w=p; w=(w-ax*w.dot(ax)).normalized(); cur=(cur-ax*cur.dot(ax)).normalized()
        an=math.atan2(ax.dot(cur.cross(w)),cur.dot(w)); s.rot(up1,Quaternion(ax,an/2)); s.rot(up2,Quaternion(ax,an/2))
        s.rot(lo,(s.h(end)-s.h(lo)).rotation_difference(a+u*D-s.h(lo)))
        if d.length>(l1+l2)*1.003: print('  reach short',end,round(d.length-l1-l2,3))
    def leg(s,sd,ankle,pole=(0,1,0),toe=(0,1,0),bend=0,roll=0):
        for _ in range(4):
            s.ik('upperleg01.'+sd,'upperleg02.'+sd,'lowerleg01.'+sd,'foot.'+sd,V(*ankle),V(*pole),(0,-1,0))
            tv=V(*toe).normalized(); sk=(s.h('lowerleg01.'+sd)-s.h('foot.'+sd)).normalized(); dfx=70-math.degrees(tv.angle(sk))
            if dfx<=.5: break
            ax=sk.cross(tv).normalized(); tv=Quaternion(ax,math.radians(dfx+.5))@tv; toe=(-tv.x,-tv.y,tv.z); gr=ankle[2]<.2
            if gr: ankle=(ankle[0],ankle[1],ankle[2]+.135*math.sin(math.radians(dfx))); bend=min(50,bend+dfx)
        b=s.B['foot.'+sd]; R0=b.matrix.to_3x3()@s.r.data.bones[b.name].matrix_local.to_3x3().inverted(); f=V(*toe).normalized()
        z=(s.h('lowerleg01.'+sd)-b.head); z=Vector((0,0,1)) if abs(f.z)<.15 else z
        z=(z-f*z.dot(f)).normalized(); x=(-f).cross(z)*-1; x=(-f).cross(z); D=Matrix((x,-f,z)).transposed(); D=D@Matrix.Rotation(math.radians(roll),3,'Y')
        s.rot(b.name,(D@R0.inverted()).to_quaternion()); s.toe[sd]=bend
    def palm(s,sd):
        w=s.h('wrist.'+sd); a=s.h('finger2-1.'+sd)-w; b=s.h('finger5-1.'+sd)-w; f=(s.h('finger3-1.'+sd)-w).normalized(); n=a.cross(b).normalized()*(1 if sd=='L' else -1)*s.sgn()
        n=(n-f*n.dot(f)).normalized(); return f,n
    def sgn(s):
        if not hasattr(s,'_s'):
            J=s.J; w=J['wrist.L']; n=(J['finger2-1.L']-w).cross(J['finger5-1.L']-w); s._s=1 if n.dot(J['finger1-3.L']+J['finger3-3.L']-2*J['finger3-1.L'])>0 else -1
        return s._s
    def arm(s,sd,wrist,pole,fdir=None,pn=None,lift=.28):
        t=V(*wrist); a=s.h('upperarm01.'+sd); q=(s.h('lowerarm01.'+sd)-a).rotation_difference(t-a)
        if lift: s.rot('clavicle.'+sd,Quaternion().slerp(q,lift*.45)); s.rot('shoulder01.'+sd,Quaternion().slerp(q,lift*.55))
        s.ik('upperarm01.'+sd,'upperarm02.'+sd,'lowerarm01.'+sd,'wrist.'+sd,t,V(*pole),(0,1,0))
        if fdir is None: return
        F=V(*fdir).normalized(); P=V(*pn); P=(P-F*P.dot(F)).normalized()
        for bn,w in (('lowerarm02.'+sd,.5),('wrist.'+sd,1)):
            f,n=s.palm(sd); A=Matrix((f,n,f.cross(n))).transposed(); D=Matrix((F,P,F.cross(P))).transposed(); q=(D@A.inverted()).to_quaternion()
            if w<1:
                ax=(s.h('wrist.'+sd)-s.h('lowerarm01.'+sd)).normalized(); tw=2*math.atan2(Vector(q[1:]).dot(ax),q.w); tw=(tw+math.pi)%(2*math.pi)-math.pi; q=Quaternion(ax,tw*.6)
            s.rot(bn,q)
    def fingers(s,sd,curl=(18,30,20),spread=3,thumb=(5,10)):
        f,n=s.palm(sd)
        for i in (2,3,4,5):
            s.rot(f'finger{i}-1.{sd}',Quaternion(n,math.radians((3.3-i)*spread*(1 if s.across(sd)>0 else -1))))
            for j in (1,2,3): s.bendf(sd,i,j,curl[j-1]*(1+.12*(i-2)))
    def across(s,sd):
        f,n=s.palm(sd); return n.cross(f).dot(s.h('finger2-1.'+sd)-s.h('finger5-1.'+sd))
    def seg(s,sd,i,j): b=s.B[f'finger{i}-{j}.{sd}']; return b.head.copy(),b.tail.copy()
    def bendf(s,sd,i,j,deg,to=None):
        a,b=s.seg(sd,i,j); f,n=s.palm(sd); d=(b-a).normalized(); n=to or n; ax=d.cross(n)
        if ax.length<.05: ax=f.cross(n)
        s.rot(f'finger{i}-{j}.{sd}',Quaternion(ax.normalized(),math.radians(deg)))
    def grip(s,sd,ball,spread=8,gap=.0135,maxc=70,soft=False):
        c=V(*ball); f,n=s.palm(sd); sg=1 if s.across(sd)>0 else -1
        for i in (2,3,4,5): s.rot(f'finger{i}-1.{sd}',Quaternion(n,math.radians((3.4-i)*spread*sg)))
        for i in (2,3,4,5,1):
            for j in (1,2,3):
                a,b=s.seg(sd,i,j); to=(c-a).normalized(); d=(b-a).normalized(); ax=d.cross(to)
                if ax.length<1e-3: continue
                ax.normalize(); best=None
                for deg in (np.arange((-22,2,2)[j-1],(45,38,26)[j-1],1.5) if soft and i>1 else np.arange(-45,maxc,1.5)):      # first angle that brings the joint onto the surface
                    p=a+Quaternion(ax,math.radians(deg))@(b-a)
                    if (p-c).length<=R+gap+(.002 if j<3 else 0): best=deg; break
                if best is None: best=(18,22,15)[j-1]
                s.rot(f'finger{i}-{j}.{sd}',Quaternion(ax,math.radians(best)))
    def hold(s,sd,ball,c,fdir,pole,spread=8,gap=.033,reach=.075,grip=True,lift=.28):
        """palm on the ball: c = direction from ball centre to palm, fdir = finger direction"""
        c=Vector(c).normalized(); f=Vector(fdir); f=(f-c*f.dot(c)).normalized(); L=(s.J['finger3-1.L']-s.J['wrist.L']).length
        w=Vector(ball)+c*(R+gap)-f*(L*.62)+c*.012
        s.arm(sd,w,pole,f,-c,lift)
        if grip: s.grip(sd,ball,spread,soft=True)
    # ---- building
    def sub(s,name,fsel,off=None):
        idx=sorted({i for f in fsel for i in f}); mp={a:b for b,a in enumerate(idx)}; co=s.rest[idx].copy()
        o=objmesh(name,co,[[mp[i] for i in f] for f in fsel],None); o.data.update(); nn=np.array([v.normal for v in o.data.vertices])
        if off is not None: 
            co+=nn*np.array([off(c,n) for c,n in zip(co,nn)])[:,None]; o.data.vertices.foreach_set('co',co.ravel())
        for n in {k for i in idx for k in s.W[i] if k in s.B}: o.vertex_groups.new(name=n)
        for b,a in enumerate(idx):
            for k,w in s.W[a].items():
                if k in s.B: o.vertex_groups[k].add([b],w,'REPLACE')
        return o,idx
    def armw(s,i): return sum(w for k,w in s.W[i].items() if k.startswith(('upperarm','lowerarm','wrist','finger','metac')))
    def orient(s,names,ref,D,last=1):
        n=len(names)
        for i,b in enumerate(names):
            R0=s.B[ref].matrix.to_3x3()@s.r.data.bones[ref].matrix_local.to_3x3().inverted(); q=(D@R0.inverted()).to_quaternion()
            if q.w<0: q=-q
            s.rot(b,Quaternion().slerp(q,1/(n-i)*last if i<n-1 else last))
    def mocap(s,clip,f,mirror=False,air=0,head=True,arms='LR',legs='LR',lift=.25,turn=0):
        s.air=air if air<.3 else 0
        import bvh; P,G=bvh.load(clip); up3=np.array([0,1,0.]); g=lambda n:G[n][f]; pos=lambda n:P[n][f]
        fw=g('Hips')[:,2]+g('Spine1')[:,2]; fw=fw*[1,0,1]; fw/=np.linalg.norm(fw); a=math.radians(turn); fw=np.array([fw[0]*math.cos(a)+fw[2]*math.sin(a),0,-fw[0]*math.sin(a)+fw[2]*math.cos(a)]); lf=np.cross(up3,fw); m=-1 if mirror else 1
        loc=lambda v:(-float(v@lf)*m,float(v@fw),float(v[1])); vec=lambda v:V(*loc(v)); nm=lambda sd:('Left' if (sd=='L')!=mirror else 'Right')
        def D(n):
            M=g(n); l,u,w=M[:,0]*m,M[:,1],M[:,2]; return Matrix((vec(l),-vec(w),vec(u))).transposed()
        ll=lambda a,b:np.linalg.norm(pos(a)-pos(b)); leg=(s.J['upperleg01.L']-s.J['lowerleg01.L']).length+(s.J['lowerleg01.L']-s.J['foot.L']).length; k=leg/(ll('LeftUpLeg','LeftLeg')+ll('LeftLeg','LeftFoot'))
        b=s.B['root']; c=(s.J['upperleg01.L']+s.J['upperleg01.R'])/2; mid=(pos('LeftUpLeg')+pos('RightUpLeg'))/2
        b.matrix=T(Vector((0,0,mid[1]*k)))@D('Hips').to_4x4()@T(-c)@s.r.data.bones['root'].matrix_local; up()
        s.orient(('spine05','spine04','spine03','spine02','spine01'),'spine01',D('Spine1'))
        if head: s.orient(('neck01','neck02','neck03','head'),'head',D('Head'))
        un=lambda v:(-v.x,-v.y,v.z); s.pole={}
        for sd in legs:
            n=nm(sd); h=s.h('upperleg01.'+sd); d1=vec(pos(n+'Leg')-pos(n+'UpLeg')).normalized(); d2=vec(pos(n+'Foot')-pos(n+'Leg')).normalized()
            l1=(s.J['upperleg01.L']-s.J['lowerleg01.L']).length; l2=(s.J['lowerleg01.L']-s.J['foot.L']).length; kn=h+d1*l1; an=kn+d2*l2; pl=kn-(h+an)/2; pl=pl if pl.length>.035 else vec(g(n+'Leg')[:,2])
            t=vec(g(n+'Foot')[:,2]); toe=vec(g(n+'ToeBase')[:,2]); pit=math.degrees(math.asin(max(-1,min(1,t.normalized().z)))); pt=math.degrees(math.asin(max(-1,min(1,toe.normalized().z))))
            if abs(pit)<14 and not air: t.z=0
            s.leg(sd,un(an),un(pl),un(t),bend=max(0,min(48,-pit if not air and pit<-14 else max(0,pt-pit)*.6)))
        for sd in arms:
            n=nm(sd); q=lambda a_,b_:vec(pos(b_)-pos(a_)).normalized(); l1=(s.J['upperarm01.L']-s.J['lowerarm01.L']).length; l2=(s.J['lowerarm01.L']-s.J['wrist.L']).length
            d1,d2=q(n+'Arm',n+'ForeArm'),q(n+'ForeArm',n+'Hand'); h=s.h('upperarm01.'+sd); w=h+d1*l1+d2*l2; e=h+d1*l1; pl=e-(h+w)/2; pl=pl if pl.length>.04 else Vector((0,.5,-1))
            F=vec(g(n+'Hand')[:,0]*(1 if n=='Left' else -1)); F=(F.normalized()*.6+d2*.8); pn=-vec(g(n+'Hand')[:,1]); s.pole[sd]=un(pl); s.arm(sd,un(w),un(pl),lift=lift); s.relax(sd,pn)
        z=1e9
        for sd in 'LR':
            bm=s.bonem('foot.'+sd); j=s.J['foot.'+sd]; y=j.y; an=math.radians(s.toe[sd]); q=[Vector((j.x,y+.055,-.016)),Vector((j.x,y-.115,-.016)),Vector((j.x,y-.115-.075*math.cos(an),-.016+.075*math.sin(an)))]; z=min(z,min((bm@p).z for p in q))
        r=s.B['root']; r.matrix=T(Vector((0,0,air-z)))@r.matrix; up(); return s
    def relax(s,sd,pn,lim=55):
        """hand follows the forearm; roll towards the captured palm within a comfortable range"""
        ax=(s.h('wrist.'+sd)-s.h('lowerarm01.'+sd)).normalized(); f,n=s.palm(sd); a=n-ax*n.dot(ax); b=pn-ax*pn.dot(ax)
        an=math.atan2(ax.dot(a.cross(b)),a.dot(b)) if b.length>.25 else 0; L_=math.radians(lim); an=max(-L_,min(L_,an))
        s.rot('lowerarm01.'+sd,Quaternion(ax,an*.25)); s.rot('lowerarm02.'+sd,Quaternion(ax,an*.45)); s.rot('wrist.'+sd,Quaternion(ax,an*.3))
        f,n=s.palm(sd); q=f.rotation_difference((ax*.85+n*-.12+f*.25).normalized()); s.rot('wrist.'+sd,q)
    def armsfrom(s,clip,f,arms='LR',mirror=False,lift=.25,out=0,fore=0):
        """arms of another capture, transferred relative to the rib cage"""
        import bvh; P,G=bvh.load(clip); M=G['Spine1'][f]; m=-1 if mirror else 1; C=s.B['spine01'].matrix.to_3x3()@s.r.data.bones['spine01'].matrix_local.to_3x3().inverted()
        def vec(v): l=M.T@v; return C@Vector((l[0]*m,-l[2],l[1]))
        un=lambda v:(-v.x,-v.y,v.z)
        for sd in arms:
            n='Left' if (sd=='L')!=mirror else 'Right'; q=lambda a_,b_:vec(P[b_][f]-P[a_][f]).normalized(); l1=(s.J['upperarm01.L']-s.J['lowerarm01.L']).length; l2=(s.J['lowerarm01.L']-s.J['wrist.L']).length
            d1,d2=q(n+'Arm',n+'ForeArm'),q(n+'ForeArm',n+'Hand'); o=s.h('upperarm01.'+sd); sg=1 if sd=='L' else -1
            # different body widths: swing the whole arm / the forearm slightly away from the trunk
            fwd=(C@Vector((0,-1,0))).normalized(); upv=(C@Vector((0,0,1))).normalized(); Q1=Quaternion(fwd,math.radians(out)*sg); side=(C@Vector((sg,0,0))).normalized()
            if (Q1@Vector(d1)).dot(side)<Vector(d1).dot(side): Q1=Q1.inverted()
            Q2=Quaternion(upv,math.radians(fore)*sg)
            if (Q2@Vector(d2)).dot(side)<Vector(d2).dot(side): Q2=Q2.inverted()
            d1=Q1@d1; d2=Q2@(Q1@d2); w=o+d1*l1+d2*l2; pl=o+d1*l1-(o+w)/2; pl=pl if pl.length>.04 else Vector((0,.5,-1)); s.pole[sd]=un(pl)
            s.arm(sd,un(w),un(pl),lift=lift); s.relax(sd,vec(-G[n+'Hand'][f][:,1]))
        return s
    def wl(s,sd): h=s.h('wrist.'+sd); return Vector((-h.x,-h.y,h.z))
    def carry(s,sd,c,fdir,gap=.034,spread=8,push=(0,0,0)):
        """keep the captured hand position, put the ball against the palm; returns ball (r,f,u)"""
        c=Vector(c).normalized(); f=Vector(fdir); f=(f-c*f.dot(c)).normalized(); L=(s.J['finger3-1.L']-s.J['wrist.L']).length; B=s.wl(sd)+Vector(push)+f*(L*.62)-c*.012-c*(R+gap)
        s.hold(sd,tuple(B),c,f,s.pole[sd],spread,gap,lift=0); return tuple(B)
    def angles(s):
        A=lambda a,b,c:math.degrees((a-b).angle(c-b)); h=s.h; o=[]
        tr=(h('neck01')-h('spine05')); o.append('trunk_lean %d'%math.degrees(tr.angle(Vector((0,0,1)))))
        for d in 'LR':
            hp,k,f,sh,el,wr=[h(n+d) for n in ('upperleg01.','lowerleg01.','foot.','upperarm01.','lowerarm01.','wrist.')]
            o.append('%s knee %d hip %d elbow %d shoulder %d'%(d,A(hp,k,f),A(hp+tr,hp,k),A(sh,el,wr),A(sh-tr,sh,el)))
        print('ANG',s.key,' | '.join(o))
    def audit(s):
        h=s.h; A=lambda u,v:math.degrees(u.angle(v)); bad=[]; out=[]
        def chk(n,v,lo,hi): out.append('%s %d'%(n,v)); (lo<=v<=hi) or bad.append('%s=%d (erlaubt %d..%d)'%(n,v,lo,hi))
        R=lambda n:s.B[n].matrix.to_3x3()@s.r.data.bones[n].matrix_local.to_3x3().inverted()
        def ypr(Ra,Rb):   # rotation of b relative to a: flexion, side bend, twist
            q=(Ra.inverted()@Rb).to_euler('XYZ'); return [math.degrees(x) for x in q]
        x,y,z=ypr(R('root'),R('spine01')); chk('Rumpf-Beugung',x,-30,75); chk('Rumpf-Seite',abs(y),0,35); chk('Rumpf-Drehung',abs(z),0,50)
        x,y,z=ypr(R('spine01'),R('head')); chk('Kopf-Nick',x,-65,50); chk('Kopf-Seite',abs(y),0,42); chk('Kopf-Drehung',abs(z),0,80)
        for d in 'LR':
            sh,el,wr,hp,kn,an=[h(n+d) for n in ('upperarm01.','lowerarm01.','wrist.','upperleg01.','lowerleg01.','foot.')]
            chk(d+' Knie',180-A(kn-hp,an-kn),35,180); chk(d+' Ellbogen',180-A(el-sh,wr-el),32,178)
            t=R('root').inverted()@(kn-hp); chk(d+' Huefte-Beugung',math.degrees(math.atan2(-t.y,-t.z)),-35,135); chk(d+' Huefte-Abspreizen',math.degrees(math.asin(max(-1,min(1,t.x*(1 if d=='L' else -1)/t.length)))),-28,55)
            f=R('foot.'+d)@Vector((0,-1,0)); sk=(kn-an).normalized(); chk(d+' Sprunggelenk',A(f,sk),62,150)
            fx=R('lowerleg01.'+d)@Vector((0,-1,0)); ax=sk; p=lambda v:(v-ax*v.dot(ax)); chk(d+' Fuss-Drehung',A(p(f),p(fx)) if p(f).length>.2 else 0,0,45)
            F,n=s.palm(d); fa=(wr-el).normalized(); fl=math.degrees(math.asin(max(-1,min(1,fa.dot(n)*-1)))); chk(d+' Handgelenk-Beugung',-fl if False else math.degrees(math.atan2(F.dot((n-fa*n.dot(fa)).normalized()) if abs(n.dot(fa))<.99 else 0,1)) if False else A(fa,F),0,82)
            q=(s.r.data.bones['lowerarm01.'+d].matrix_local.to_3x3().inverted()@R('lowerarm01.'+d).inverted()@R('wrist.'+d)@s.r.data.bones['lowerarm01.'+d].matrix_local.to_3x3()).to_quaternion(); tw=math.degrees(2*math.atan2(q.y,q.w)); tw=(tw+180)%360-180; chk(d+' Unterarm-Drehung',tw,-110,110)
            for i in range(1,6):
                for j in (2,3):
                    a,b=s.seg(d,i,j-1); c,e=s.seg(d,i,j); v=A(b-a,e-c)
                    if v>105: bad.append(f'{d} Finger{i}-{j}={v:.0f}')
        m=[('head','head',.08),('spine05','spine01',.43)]+[(a+d,b+d,w) for d in 'LR' for a,b,w in (('upperleg01.','lowerleg01.',.14),('lowerleg01.','foot.',.06),('upperarm01.','lowerarm01.',.027),('lowerarm01.','wrist.',.022))]
        com=sum(((h(a)+h(b))/2*w for a,b,w in m),Vector())/sum(w for *_,w in m); L,Q=h('foot.L'),h('foot.R'); low=[v for v in (L,Q) if v.z<.20]; 
        if low:
            a=low[0]; b=low[-1]; ab=(b-a); ab.z=0; t=max(0,min(1,(com-a).to_2d().dot(ab.to_2d())/max(ab.length_squared,1e-6))); o=(com.to_2d()-(a+ab*t).to_2d()).length; out.append('Schwerpunkt-Abstand %.2f m'%o)
        print('AUD',s.key,'FEHLER: '+'; '.join(bad) if bad else 'ok'); print('   ',', '.join(out))
    def finish(s,loc=(0,0,0),yaw=0,sim=True,frames=46):
        s.audit(); s.P=T(Vector(loc))@Matrix.Rotation(math.radians(yaw),4,'Z')
        if POSE: return s
        sc=bpy.context.scene; J=s.J; hipz=J['upperleg01.L'].z; kn=J['lowerleg01.L'].z; sh=J['upperarm01.L']; waist=J['spine04'].z; fem=s.key[0]=='f'
        pose={b.name:b.matrix_basis.copy() for b in s.B}
        for b in s.B:
            b.matrix_basis=Matrix(); b.keyframe_insert('rotation_quaternion',frame=1); b.keyframe_insert('location',frame=1)
            b.matrix_basis=pose[b.name]; b.keyframe_insert('rotation_quaternion',frame=26); b.keyframe_insert('location',frame=26)
        g=lambda n:[f for f in s.faces if all(n in s.W[i] for i in f)]
        ny=J['neck01'].y; neck=lambda c:c[2]>sh.z-.03 and (c[0]/.078)**2+((c[1]-ny-.005)/(.105 if c[1]<ny else .075))**2<1+.0*c[2] and c[2]>sh.z+(.0 if c[1]<ny else .045)
        tights=g('helper-tights'); body=g('body'); ctr=lambda f:s.rest[list(f)].mean(0)
        jer=[f for f in tights if max(s.armw(i) for i in f)<.5 and ctr(f)[2]>hipz+.0 and not neck(ctr(f))]
        sho=[f for f in tights if max(s.armw(i) for i in f)<.5 and kn+.03<ctr(f)[2]<waist-.015]
        def oj(c,n): return float(np.interp(c[2],[hipz,waist,waist+.12,sh.z-.05,sh.z+.06],[.010,.026,.034,.026,.010] if fem else [.010,.034,.046,.030,.010]))
        def os_(c,n):
            out=np.sign(c[0])*n[0]; return float(np.interp(c[2],[kn,hipz-.06,hipz+.03,waist],[.075,.055,.032,.015]))*(1 if c[2]>hipz-.02 else .45+.55*max(0,min(1,out+.6)))
        jo,_=s.sub('jersey',jer,oj); so,_=s.sub('shorts',sho,os_)
        bo,_=s.sub('col',body); 
        def pin(o,fn):
            v=o.vertex_groups.new(name='PIN')
            for x in o.data.vertices: v.add([x.index],fn(x.co),'REPLACE')
        pin(jo,lambda c:max(float(np.interp(c.z,[sh.z-.03,sh.z+.03],[0,1])),float(np.interp(c.z,[hipz+.05,waist-.03],[1,0]))))
        pin(so,lambda c:float(np.interp(c.z,[waist-.075,waist-.045],[0,1])))
        for o in (bo,jo,so):
            if o is not bo: a=o.modifiers.new('s','SUBSURF'); a.levels=a.render_levels=1
            a=o.modifiers.new('a','ARMATURE'); a.object=s.r
        c=bo.modifiers.new('c','COLLISION'); bo.collision.thickness_outer=.006; bo.collision.cloth_friction=8
        for o in (jo,so):
            if not sim: continue
            c=o.modifiers.new('c','CLOTH'); t=c.settings; t.quality=7; t.mass=.22; t.tension_stiffness=t.compression_stiffness=15; t.shear_stiffness=4; t.bending_stiffness=.05; t.air_damping=1.5; t.vertex_group_mass='PIN'; t.pin_stiffness=1
            c.collision_settings.distance_min=.004; c.collision_settings.collision_quality=3; c.point_cache.frame_start=1; c.point_cache.frame_end=frames
        for f in range(1,frames+1): sc.frame_set(f)
        dg=bpy.context.evaluated_depsgraph_get()
        P=T(Vector(loc))@Matrix.Rotation(math.radians(yaw),4,'Z'); s.P=P
        def bake(o,nm):
            me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); x=bpy.data.objects.new(nm,me); bpy.context.collection.objects.link(x); smooth(x); return s.add(x)
        def skinned(fs,nm):
            o,idx=s.sub(nm,fs); a=o.modifiers.new('a','ARMATURE'); a.object=s.r; up(); global dg_; e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()); me=bpy.data.meshes.new_from_object(e); 
            x=bpy.data.objects.new(nm+'_',me); bpy.context.collection.objects.link(x); smooth(x)
            at=me.attributes.new('rest','FLOAT_VECTOR','POINT'); at.data.foreach_set('vector',s.rest[idx].astype('f').ravel()); bpy.data.objects.remove(o); return s.add(x),idx
        jm,sm=bake(jo,'jerseyR'),bake(so,'shortsR')
        col=(.78,.79,.80,1) if s.kit=='white' else lin('#123f4d')
        tr=mat('trim',lin('#14424f') if s.kit=='white' else (.62,.66,.67,1),.7)
        s.trim(jm,tr,False); s.trim(sm,tr,True)
        for x in (jm,sm):
            x.data.materials.clear(); x.data.materials.append(cloth_mat(col)); 
            a=x.modifiers.new('sm','SMOOTH'); a.factor=.5; a.iterations=2
            a=x.modifiers.new('sol','SOLIDIFY'); a.thickness=.0022; a.offset=1; a=x.modifiers.new('ss','SUBSURF'); a.levels=a.render_levels=1
        ank=J['foot.L'].z
        def hidden(f):
            c=ctr(f)
            if c[2]<ank+.015: return True
            if max(s.armw(i) for i in f)>.12: return False
            return hipz-.12<c[2]<sh.z-.10 or (kn+.13<c[2]<=hipz-.1)
        bd=[f for f in body if not hidden(f)]
        uv=s.o.data.uv_layers[0].data; fi={tuple(p.vertices):p.loop_start for p in s.o.data.polygons}
        x,idx=skinned(bd,'body'); u=x.data.uv_layers.new(name='UVMap').data; k=0
        for p,f in zip(x.data.polygons,bd):
            for j in range(len(f)): u[p.loop_start+j].uv=uv[fi[f]+j].uv
        x.data.materials.clear(); x.data.materials.append(skin_mat(SKIN[s.key],s)); a=x.modifiers.new('ss','SUBSURF'); a.levels=1; a.render_levels=2; s.bodyobj=x
        for sd in 'lr':
            e,ix=skinned(g(f'helper-{sd}-eye'),'eye'); ce=s.rest[ix].mean(0); e.data.materials.clear(); e.data.materials.append(eye_mat(ce)); a=e.modifiers.new('ss','SUBSURF'); a.render_levels=a.levels=2
            for n in '12':
                l,_=skinned(g(f'helper-{sd}-eyelashes-{n}'),'lash'); l.data.materials.clear(); l.data.materials.append(mat('lash',(.01,.008,.007,1),.6,Alpha=.55))
        for n in ('upper','lower'): t,_=skinned(g(f'helper-{n}-teeth'),'teeth'); t.data.materials.clear(); t.data.materials.append(mat('teeth',(.75,.72,.65,1),.25))
        socks=[f for f in body if ank+.0<ctr(f)[2]<ank+.13 and max(s.armw(i) for i in f)<.1]
        ix_=None; o,ix=s.sub('sock',socks,lambda c,n:.004); a=o.modifiers.new('a','ARMATURE'); a.object=s.r; up(); me=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); y=bpy.data.objects.new('sockR',me); bpy.context.collection.objects.link(y); smooth(y); bpy.data.objects.remove(o); s.add(y)
        y.data.materials.append(cloth_mat((.8,.8,.79,1),rib=True)); a=y.modifiers.new('sol','SOLIDIFY'); a.thickness=.003; a.offset=1; a=y.modifiers.new('ss','SUBSURF'); a.levels=a.render_levels=2
        for sd in 'LR': s.mkshoe(sd)
        s.mkhair(body)
        for o in (bo,jo,so,s.o,s.r): o.hide_render=True; o.hide_viewport=True
        lo=min((x.matrix_world@y.co).z for x in s.out if x.name.startswith('sole') for y in x.data.vertices)
        if lo<.05: P=T(Vector((0,0,.002+getattr(s,'air',0)-lo)))@P; s.P=P
        for x in s.out: x.matrix_world=P@x.matrix_world
        PL.append(s); return s
    def trim(s,x,m,sh):
        pc=(s.h('upperleg01.L')+s.h('upperleg01.R'))/2
        bm=bmesh.new(); bm.from_mesh(x.data); ed={e for e in bm.edges if e.is_boundary}
        while ed:
            e=ed.pop(); a,b=e.verts; L=[a,b]
            while True:
                n=[k for k in L[-1].link_edges if k in ed]
                if not n: break
                ed.discard(n[0]); L.append(n[0].other_vert(L[-1]))
            if len(L)<12: continue
            P=np.array([v.co for v in L[:-1]])
            for _ in range(3): P=.25*np.roll(P,1,0)+.5*P+.25*np.roll(P,-1,0)
            low=(Vector(P.mean(0))-pc).length<.17
            if low: continue
            s.add(tube([tuple(p) for p in P],.0095 if low else .0042,m,True))
        bm.free()
    def add(s,x): s.out.append(x); return x
    def w(s,p): return s.P@V(*p)
    def bonem(s,n): return s.B[n].matrix@s.r.data.bones[n].matrix_local.inverted()
    def mkshoe(s,sd):
        ft=[i for i in range(13380) if s.W[i].get('body') is not None and s.rest[i][2]<s.J['foot.L'].z*.9 and (s.rest[i][0]>0)==(sd=='L')]
        p=s.rest[ft]; heel=p[p[:,1].argmax()]; hx=p[p[:,1]>p[:,1].max()-.03][:,0].mean(); tx=p[p[:,1]<p[:,1].min()+.03][:,0].mean(); y0=p[:,1].max()+.012; y1=p[:,1].min()-.016
        Ln=y0-y1; Wd=np.ptp(p[:,0])*.5+.004; z0=p[:,2].min()-.016; H=s.J['foot.L'].z-z0+.028; bm=s.bonem('foot.'+sd); hinge=.70; an=math.radians(s.toe[sd]); inn=-1 if sd=='L' else 1
        def warp(t,x,z):
            y=y0-t*Ln; cx=hx+(tx-hx)*t+inn*.006*math.sin(math.pi*t)
            q=Vector((cx+x,y,z0+z))
            if t>hinge and an:      # bend toes up relative to the foot
                h=Vector((0,y0-hinge*Ln,z0+.012)); k=min(1,(t-hinge)/.12); d=q-h; q=h+Matrix.Rotation(-an*k,3,'X')@d
            return bm@q
        wf=lambda t:Wd*float(np.interp(t,[0,.02,.06,.15,.35,.5,.7,.82,.92,.97,1],[.25,.42,.58,.70,.70,.80,1,.97,.74,.5,.2]))
        hf=lambda t:float(np.interp(t,[0,.03,.12,.30,.42,.55,.7,.85,.95,1],[H*.86,H*.98,H,H*.98,H*.84,H*.62,.062,.05,.036,.018]))
        spr=lambda t:.012*max(0,(t-.8)/.2)**2
        # upper
        tt=np.concatenate([np.linspace(0,.1,7)[:-1],np.linspace(.1,.9,26)[:-1],np.linspace(.9,1,8)]); n=28; vs=[];fs=[]
        for t in tt:
            for k in range(n):
                a=math.pi*k/(n-1); e=.62 if t<.4 else .8; cx=math.copysign(abs(math.cos(a))**e,math.cos(a)); cz=abs(math.sin(a))**e
                bulge=1-.22*(cz**2)*(1 if t<.55 else .5)
                vs.append(warp(t,wf(t)*.97*cx*bulge,.018+spr(t)+(hf(t)-.018)*cz))
        for i in range(len(tt)-1):
            for k in range(n-1): fs.append((i*n+k,i*n+k+1,(i+1)*n+k+1,(i+1)*n+k))
        fs+= [tuple(range(n))[::-1],tuple(range((len(tt)-1)*n,len(tt)*n))]
        u=s.add(objmesh('upper',vs,fs,cloth_mat(lin(s.shoe),knit=True))); a=u.modifiers.new('ss','SUBSURF'); a.levels=a.render_levels=1
        # sole: rounded slab with a side wall
        vs=[];fs=[]; ring=[(-1,.004),(-1.05,.012),(-1.03,.026),(-.93,.033),(.93,.033),(1.03,.026),(1.05,.012),(1,.004),(.8,0),(0,0),(-.8,0)]; m=len(ring)
        for t in tt:
            for x,z in ring: vs.append(warp(-.012+t*1.024,(wf(t)+.003)*x,z*(1.25 if t<.35 else 1)+spr(t)))
        for i in range(len(tt)-1):
            for k in range(m): fs.append((i*m+k,i*m+(k+1)%m,(i+1)*m+(k+1)%m,(i+1)*m+k))
        fs+=[tuple(range(m))[::-1],tuple(range((len(tt)-1)*m,len(tt)*m))]
        so=s.add(objmesh('sole',vs,fs,mat('rubber',(.72,.72,.69,1),.5))); a=so.modifiers.new('ss','SUBSURF'); a.levels=a.render_levels=2
        # tread, tongue edge, laces and side panel
        rb=mat('tread',(.045,.05,.055,1),.6)
        for t in np.arange(.05,.96,.028):
            w=wf(t)*.86; s.add(tube([warp(t+.012*(j%2),w*(j/4-1),-.0005+spr(t)) for j in range(9)],.0022,rb))
        lc=mat('lace',(.85,.85,.83,1) if s.shoe!='#e9e9e4' else (.10,.30,.36,1),.8)
        top=lambda t,x:warp(t,wf(t)*x,.018+(hf(t)-.018)*(1-abs(x)**2.6)**.6+.005)
        for j,t in enumerate(np.linspace(.43,.68,6)):
            for d in (1,-1): s.add(tube([top(t+.028*q*d,x) for q,x in zip(np.linspace(-.5,.5,9),np.linspace(-.42,.42,9))],.0024,lc))
        ac=mat('accent',lin('#12404e') if s.shoe=='#e9e9e4' else (.7,.72,.72,1),.45)
        for sx in (1,-1):
            for q in (0,1): s.add(tube([warp(t,sx*wf(t)*(1.0-.10*k),.036+k*(hf(t)*.62-.03)) for t,k in [(.24+.06*q+.30*k,1-k) for k in np.linspace(0,1,12)]],.0042,ac))
    def mkhair(s,body):
        E=(np.array([s.rest[i] for i in range(len(s.W)) if 'helper-l-eye' in s.W[i]]).mean(0)); ez,ey=E[2],E[1]; big=(s.rest[:,2].max()-ez)/.115; HM=s.bonem('head')
        hd=[f for f in body if s.rest[list(f)].mean(0)[2]>ez-.16*big]; idx=sorted({i for f in hd for i in f}); mp={a:b for b,a in enumerate(idx)}
        tri=[t for f in hd for t in ((mp[f[0]],mp[f[1]],mp[f[2]]),(mp[f[0]],mp[f[2]],mp[f[3]]))]; co=s.rest[idx]; bv=BVHTree.FromPolygons([tuple(c) for c in co],tri); C=np.array([0,ey+.095*big,ez+.03*big])
        A=co[np.array(tri)]; ar=np.linalg.norm(np.cross(A[:,1]-A[:,0],A[:,2]-A[:,0]),axis=1); cen=A.mean(1); yy=(cen[:,1]-ey)/(.2*big)
        thr=np.interp(yy,[-.1,.08,.25,.40,.47,.66,.76,1.05],[.066,.064,.058,.040,.034,.040,-.02,-.065])*big
        ok=(cen[:,2]-ez>thr)&(np.abs(cen[:,0])<.088*big); st=s.hair
        N_,len_,rad={'buzz':(70000,.005,.00006),'short':(60000,.030,.00005),'afro':(55000,.05,.00006),'pony':(38000,.3,.00005),'bun':(38000,.3,.00005)}[st]
        pr=ar*ok; pr/=pr.sum(); ti=rng.choice(len(tri),N_,p=pr); b=rng.dirichlet((1,1,1),N_); root=(A[ti]*b[:,:,None]).sum(1); d=root-C; d/=np.linalg.norm(d,axis=1)[:,None]
        def curves(P,r,taper=.3,melanin=None):
            n,k,_=P.shape; hc=bpy.data.hair_curves.new('hair'); hc.add_curves([k]*n); hc.points.foreach_set('position',P.astype('f').ravel()); 
            ra=hc.attributes.get('radius') or hc.attributes.new('radius','FLOAT','POINT'); ra.data.foreach_set('value',np.tile(np.linspace(r,r*taper,k),n).astype('f'))
            o=bpy.data.objects.new('hair',hc); bpy.context.collection.objects.link(o); hc.materials.append(hair_mat(HAIRM[s.key])); o.matrix_world=HM; return s.add(o)
        kn=lambda q:rng.normal(0,q,(N_,3))
        t=lambda k:np.linspace(0,1,k)[None,:,None]
        if st=='buzz': curves(root[:,None]+(d+kn(.35))[:,None]*len_*t(3),rad)
        elif st=='short':
            cl=rng.normal(0,.35,(300,3)); cr=root[rng.choice(N_,300)]; near=np.concatenate([np.argmin(((q[:,None]-cr[None])**2).sum(2),1) for q in np.array_split(root,60)])
            side=np.clip((root[:,2]-ez)/(.1*big),0.12,1)[:,None]; g=d*.75+np.array([0,.15,.35])+cl[near]+kn(.13); g/=np.linalg.norm(g,axis=1)[:,None]; fl=g*len_*side*rng.uniform(.7,1.1,(N_,1)); q=t(5)
            curves(root[:,None]+fl[:,None]*q+(np.array([0,.2,-.5])[None]*len_*.5*side)[:,None]*q**2,rad)
        elif st=='afro':
            q=t(14); a1=np.cross(d,[.3,.2,.9]); a1/=np.linalg.norm(a1,axis=1)[:,None]; a2=np.cross(d,a1); ph=rng.uniform(0,6.28,(N_,1,1)); w=6.28*rng.uniform(2.5,4,(N_,1,1)); r_=.0035
            curves(root[:,None]+(d+kn(.12))[:,None]*len_*rng.uniform(.6,1.05,(N_,1,1))*q+r_*np.minimum(q*5,1)*(a1[:,None]*np.cos(ph+w*q)+a2[:,None]*np.sin(ph+w*q)),rad)
        else:
            K=np.array([0,.80,.60]); K/=np.linalg.norm(K); hit=bv.ray_cast(Vector(C+K*.3),Vector(-K)); knot=np.array(hit[0])+K*.006; k=12; q=np.linspace(0,1,k); ang=np.arccos(np.clip(d@K,-1,1))[:,None]
            P=np.zeros((N_,k,3)); r0=np.linalg.norm(root-C,axis=1)
            for j,x in enumerate(q):
                dd=(np.sin((1-x)*ang)*d+np.sin(x*ang)*K)/np.maximum(np.sin(ang),1e-4)
                for i in range(N_) if False else (): pass
                P[:,j]=dd
            # head radius per direction from a coarse table
            grid={}; lift=rng.uniform(.0015,.007,N_)
            th=np.round(np.arctan2(P[...,1],P[...,0])*30).astype(int); ps=np.round(np.arcsin(np.clip(P[...,2],-1,1))*30).astype(int); kk=th*1000+ps
            for u in np.unique(kk):
                m=np.argwhere(kk==u)[0]; dr=P[m[0],m[1]]; h=bv.ray_cast(Vector(C+dr*.3),Vector(-dr)); grid[u]=np.linalg.norm(np.array(h[0])-C) if h[0] else .1
            rr=np.vectorize(grid.get)(kk).astype(float); ker=np.array([.25,.5,.25]); rr[:,1:-1]=rr[:,:-2]*.25+rr[:,1:-1]*.5+rr[:,2:]*.25; rr[:,0]=r0
            env=np.minimum(1,q*4)[None]; P=C+P*(rr+lift[:,None]*env)[...,None]; P[:,-1]=knot+kn(.006); curves(P,rad,1)
            M3=np.array(HM.to_3x3()); n2=16000
            if st=='pony':
                q=np.linspace(0,1,14)[None,:,None]; g=getattr(s,'tail',V(0,-.7,-.5)); g=np.array(HM.to_3x3().inverted()@Vector(g).normalized()); dn=np.array(HM.to_3x3().inverted()@Vector((0,0,-1)))
                sp=rng.normal(0,.0075,(n2,3)); fan=rng.normal(0,.035,(n2,3)); L=rng.uniform(.2,.31,(n2,1,1))
                curves(knot+sp[:,None]+(K*.03+0*g)*np.sin(q*3.14)+g*L*q+dn*L*.42*q**2+fan[:,None]*q**1.4+.006*np.sin(q*9+rng.uniform(0,1,(n2,1,1))*2)*q,.00005)
                m=tube([tuple(HM@Vector(knot+.011*(np.cos(a)*np.array([1,0,0])+np.sin(a)*np.cross(K,[1,0,0])))) for a in np.linspace(0,6.28,20,endpoint=False)],.004,mat('band',(.02,.05,.06,1),.7),True); s.add(m)
            else:
                dd=rng.normal(0,1,(n2*2,3)); dd/=np.linalg.norm(dd,axis=1)[:,None]; cb=knot+K*.036; q=t(12); a1=np.cross(dd,[.3,.2,.9]); a1/=np.linalg.norm(a1,axis=1)[:,None]; a2=np.cross(dd,a1); ph=rng.uniform(0,6.28,(n2*2,1,1))
                curves(cb+dd[:,None]*(.012+.036*q*rng.uniform(.75,1.05,(n2*2,1,1)))+.004*(a1[:,None]*np.cos(ph+18*q)+a2[:,None]*np.sin(ph+18*q)),.00006)
        # eyebrows
        P=[]
        for sx in (1,-1):
            for _ in range(480):
                x=rng.uniform(0,1); th=(.008*(1-x*.75))*(.35+min(1,x*6)*.65); X=sx*(E[0]-.017*big+x*.046*big); Z=ez+(.0175+.0075*math.sin(min(1,x*1.35)*math.pi*.62)-.004*max(0,x-.7)/.3)*big+rng.uniform(-.5,.5)*th
                h=bv.ray_cast(Vector((X,ey-.12,Z)),Vector((0,1,0)))
                if h[0] is None: continue
                p=np.array(h[0]); dr=np.array([sx*(.35+x),.12*x,.9*(1-x)-.25*x]); dr/=np.linalg.norm(dr); dr=dr+np.array(h[1])*.25; P.append([p+dr*.0075*e for e in (0,.35,.7,1)])
        curves(np.array(P),.00008)
def up(): bpy.context.view_layer.update()
def cloth_mat(col,rib=False,knit=False):
    m=mat('cloth',col,.82,Sheen_Weight=.25,Sheen_Roughness=.4); L=m.node_tree.links; b=m.node_tree.nodes['Principled BSDF']; tc=N(m,'ShaderNodeTexCoord')
    if rib: w=N(m,'ShaderNodeTexWave',bands_direction='X'); w.inputs['Scale'].default_value=90; h=w.outputs[0]; L.new(tc.outputs['Object'],w.inputs[0]); D=.0008
    else: w=N(m,'ShaderNodeTexVoronoi'); w.inputs['Scale'].default_value=260 if knit else 420; w.inputs['Randomness'].default_value=.25; h=w.outputs[0]; L.new(tc.outputs['Object'],w.inputs[0]); D=.0009 if knit else .0004
    bu=N(m,'ShaderNodeBump'); bu.inputs['Distance'].default_value=D; bu.inputs['Strength'].default_value=.6; L.new(h,bu.inputs['Height'])
    if not rib and not knit:
        mp=N(m,'ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1,1,.38); mp.inputs['Rotation'].default_value=(.35,.3,0); L.new(tc.outputs['Object'],mp.inputs[0]); n=N(m,'ShaderNodeTexNoise'); n.inputs['Scale'].default_value=9; n.inputs['Detail'].default_value=2.5; n.inputs['Distortion'].default_value=1.4; L.new(mp.outputs[0],n.inputs[0])
        q=N(m,'ShaderNodeBump'); q.inputs['Distance'].default_value=.045; q.inputs['Strength'].default_value=float(os.environ.get('WR','.32')); L.new(n.outputs[0],q.inputs['Height']); L.new(q.outputs[0],bu.inputs['Normal'])
    L.new(bu.outputs[0],b.inputs['Normal']); return m
def skin_mat(hexc,p):
    c=lin(hexc); dark=sum(c[:3])<.5; m=mat('skin',c,.45,Subsurface_Weight=.22 if not dark else .12,Subsurface_Scale=.012,Coat_Weight=.07,Coat_Roughness=.35); m.node_tree.nodes['Principled BSDF'].inputs['Subsurface Radius'].default_value=(1,.35,.18)
    nt=m.node_tree; L=nt.links; b=nt.nodes['Principled BSDF']; a=N(m,'ShaderNodeAttribute',attribute_name='rest')
    n=N(m,'ShaderNodeTexNoise'); n.inputs['Scale'].default_value=16; n.inputs['Detail'].default_value=7; n.inputs['Roughness'].default_value=.65; L.new(a.outputs['Vector'],n.inputs[0])
    r=N(m,'ShaderNodeValToRGB'); e=r.color_ramp.elements; e[0].position=.28; e[1].position=.72; e[0].color=(c[0]*.74,c[1]*.62,c[2]*.58,1); e[1].color=(min(1,c[0]*1.18),c[1]*1.16,c[2]*1.14,1); L.new(n.outputs[0],r.inputs[0])
    M='/home/user/makehumancommunity/mpfb2/src/mpfb/data/textures/'; last=r.outputs[0]
    for f,k in (('mpfb_lips.jpg',(.72,.42,.42)),('mpfb_fingernails.jpg',(1.12,1.02,1.0))):
        t=N(m,'ShaderNodeTexImage'); t.image=bpy.data.images.load(M+f,check_existing=True); t.image.colorspace_settings.name='Non-Color'; x=N(m,'ShaderNodeMix',data_type='RGBA'); x.inputs[7].default_value=(c[0]*k[0],c[1]*k[1],c[2]*k[2],1); mu=N(m,'ShaderNodeMath',operation='MULTIPLY'); mu.inputs[1].default_value=.7; L.new(t.outputs[0],mu.inputs[0]); L.new(mu.outputs[0],x.inputs[0]); L.new(last,x.inputs[6]); last=x.outputs[2]
    L.new(last,b.inputs['Base Color'])
    po=N(m,'ShaderNodeTexVoronoi'); po.inputs['Scale'].default_value=620; L.new(a.outputs['Vector'],po.inputs[0]); fi=N(m,'ShaderNodeTexNoise'); fi.inputs['Scale'].default_value=130; fi.inputs['Detail'].default_value=6; L.new(a.outputs['Vector'],fi.inputs[0])
    ad=N(m,'ShaderNodeMath',operation='ADD'); L.new(po.outputs[0],ad.inputs[0]); L.new(fi.outputs[0],ad.inputs[1]); bu=N(m,'ShaderNodeBump'); bu.inputs['Distance'].default_value=.0006; bu.inputs['Strength'].default_value=.45; L.new(ad.outputs[0],bu.inputs['Height']); L.new(bu.outputs[0],b.inputs['Normal'])
    ro=N(m,'ShaderNodeMapRange'); ro.inputs[3].default_value=.32; ro.inputs[4].default_value=.6; L.new(fi.outputs[0],ro.inputs[0]); L.new(ro.outputs[0],b.inputs['Roughness']); return m
def eye_mat(ce):
    m=mat('eye',(.8,.78,.75,1),.1,Coat_Weight=1,Coat_Roughness=.02); L=m.node_tree.links; b=m.node_tree.nodes['Principled BSDF']; a=N(m,'ShaderNodeAttribute',attribute_name='rest'); s=N(m,'ShaderNodeVectorMath',operation='SUBTRACT'); s.inputs[1].default_value=(ce[0],-9,ce[2]); L.new(a.outputs['Vector'],s.inputs[0])
    f=N(m,'ShaderNodeVectorMath',operation='MULTIPLY'); f.inputs[1].default_value=(1,0,1); L.new(s.outputs[0],f.inputs[0]); l=N(m,'ShaderNodeVectorMath',operation='LENGTH'); L.new(f.outputs[0],l.inputs[0]); mr=N(m,'ShaderNodeMapRange'); mr.inputs[2].default_value=.0135; L.new(l.outputs['Value'],mr.inputs[0])
    r=N(m,'ShaderNodeValToRGB'); e=r.color_ramp.elements; e[0].position=0; e[0].color=(.002,.002,.002,1); e[1].position=1; e[1].color=(.62,.55,.5,1)
    for p,c in ((.17,(.002,.002,.002,1)),(.21,(.07,.03,.012,1)),(.40,(.045,.018,.008,1)),(.44,(.008,.005,.004,1)),(.50,(.66,.62,.58,1))): x=e.new(p); x.color=c
    L.new(mr.outputs[0],r.inputs[0]); L.new(r.outputs[0],b.inputs['Base Color']); return m
def hair_mat(mel):
    m=bpy.data.materials.new('hair'); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); o=nt.nodes.new('ShaderNodeOutputMaterial'); h=nt.nodes.new('ShaderNodeBsdfHairPrincipled'); h.parametrization='MELANIN'; h.inputs['Melanin'].default_value=mel; h.inputs['Roughness'].default_value=.32; h.inputs['Random Color'].default_value=.2; nt.links.new(h.outputs[0],o.inputs[0]); return m

PL=[]
def contacts(rim=None):
    """penetration checks on the finished meshes"""
    up(); dg=bpy.context.evaluated_depsgraph_get(); balls=[o for o in bpy.data.objects if o.data and getattr(o.data,'materials',None) and o.data.materials and o.data.materials[0] and o.data.materials[0].name.startswith('ball')]
    tr={}
    for p in PL:
        o=p.bodyobj; M=o.matrix_world; v=[M@x.co for x in o.data.vertices]; f=[tuple(q.vertices) for q in o.data.polygons]; tr[p]=(v,f)
        fl=min((x.matrix_world@y.co).z for x in p.out if x.name.startswith('sole') for y in x.data.vertices); print('KON',p.key,'tiefster Sohlenpunkt %.3f m'%fl)
        rest=np.zeros(len(v)*3); o.data.attributes['rest'].data.foreach_get('vector',rest); rest=rest.reshape(-1,3); el=p.J['lowerarm01.L'].x; arm=np.abs(rest[:,0])>el-.02; deep=np.abs(rest[:,0])>el+.07
        fo=[q for q in f if not any(arm[i] for i in q)]; J=[x for x in p.out if x.name.startswith(('jerseyR','shortsR'))]; 
        for nm,bv in [('Koerper',BVHTree.FromPolygons(v,fo))]+[(x.name[:6],BVHTree.FromPolygons([x.matrix_world@y.co for y in x.data.vertices],[tuple(q.vertices) for q in x.data.polygons])) for x in J]:
            d=0;c=0
            for i in np.where(deep)[0][::2]:
                n=bv.find_nearest(v[i],.05)
                if n[0] is not None and (v[i]-n[0]).dot(n[1])<-.003: c+=1; d=max(d,n[3])
            if c>3: print('KON',p.key,'Arm steckt in',nm,c,'Punkte, %.3f m'%d)
        for b in balls:
            dd=[(x-b.matrix_world.translation).length for x in v]; k=sum(x<R-.006 for x in dd)
            if min(dd)<R+.05: print('KON',p.key,'Ball: naechster Hautpunkt %.3f m'%(min(dd)-R),'eingedrungen',k)
            for x in J:
                m=min((x.matrix_world@y.co-b.matrix_world.translation).length for y in x.data.vertices)-R
                if m<-.004: print('KON',p.key,'Ball in Trikot %.3f'%m)
    for i,p in enumerate(PL):
        for q in PL[i+1:]:
            n=len(BVHTree.FromPolygons(*tr[p]).overlap(BVHTree.FromPolygons(*tr[q])))
            if n: print('KON',p.key,q.key,'Koerper ueberlappen',n)
