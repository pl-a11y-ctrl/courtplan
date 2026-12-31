import bpy,math,sys,os
from mathutils import Vector as V,Matrix
OUT=os.path.dirname(os.path.abspath(__file__))+'/out';os.makedirs(OUT,exist_ok=True)
S=bpy.context.scene
def srgb(h):
    c=[int(h[i:i+2],16)/255 for i in(1,3,5)];return [x/12.92 if x<=.04045 else((x+.055)/1.055)**2.4 for x in c]+[1]
MAT={}
def mat(n,col,rough=.5,emit=0,alpha=1,sub=0,coat=0,metal=0):
    if n in MAT:return MAT[n]
    m=bpy.data.materials.new(n);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];I=b.inputs
    I['Base Color'].default_value=srgb(col);I['Roughness'].default_value=rough;I['Metallic'].default_value=metal;I['Alpha'].default_value=alpha
    I['Subsurface Weight'].default_value=sub;I['Subsurface Radius'].default_value=(.05,.03,.02);I['Coat Weight'].default_value=coat
    if emit:I['Emission Color'].default_value=srgb(col);I['Emission Strength'].default_value=emit
    MAT[n]=m;return m
def reset():
    MAT.clear()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    global S;S=bpy.context.scene
def put(o,m):
    o.data.materials.clear();o.data.materials.append(m)
    if o.type=='MESH':
        for p in o.data.polygons:p.use_smooth=True
    return o
def sph(p,r,m=None,sc=(1,1,1),seg=32):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r,location=p,segments=seg,ring_count=seg//2);o=bpy.context.object;o.scale=sc
    return put(o,m) if m else o
def capsule(a,b,r1,r2):
    a,b=V(a),V(b);d=b-a;L=max(d.length,1e-4);q=d.to_track_quat('Z','Y');os_=[]
    bpy.ops.mesh.primitive_cone_add(vertices=28,radius1=r1,radius2=r2,depth=L,location=(a+b)/2);o=bpy.context.object;o.rotation_mode='QUATERNION';o.rotation_quaternion=q;os_.append(o)
    os_+=[sph(a,r1,seg=24),sph(b,r2,seg=24)];return os_
def blob(objs,m,vox=.018,it=6):
    for o in bpy.context.selected_objects:o.select_set(False)
    for o in objs:o.select_set(True)
    bpy.context.view_layer.objects.active=objs[0];bpy.ops.object.join();o=bpy.context.object
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    r=o.modifiers.new('r','REMESH');r.mode='VOXEL';r.voxel_size=vox
    s=o.modifiers.new('s','SMOOTH');s.factor=.6;s.iterations=it
    bpy.ops.object.modifier_apply(modifier='r');bpy.ops.object.modifier_apply(modifier='s');return put(o,m)
def ik(a,t,l1,l2,pole):
    a,t=V(a),V(t);d=t-a;L=d.length;mx=(l1+l2)*.995
    if L>mx:t=a+d*(mx/L);d=t-a;L=mx
    u=d.normalized();p=V(pole);p=(p-u*p.dot(u));p=p.normalized() if p.length>1e-5 else V((0,1,0))
    x=(l1*l1-l2*l2+L*L)/(2*L);h=math.sqrt(max(0,l1*l1-x*x));return a+u*x+p*h,t
def fig(pel,neck,yaw=0,hands=None,feet=None,elb=((0,0,-1),(0,0,-1)),kne=None,head=(0,0,0),toes=(None,None),team='hell',twist=0,k=1,look=0,sole=False):
    """hands, feet: (left, right) in the world; yaw 0 looks to the right, -90 to the camera"""
    pel,neck=V(pel),V(neck);y=math.radians(yaw);f=V((math.cos(y),math.sin(y),0));l=V((-f.y,f.x,0));t=math.radians(yaw+twist);ls=V((-math.sin(t),math.cos(t),0))
    body=mat('hell','#fffaf3',.42,sub=.15,coat=.15) if team=='hell' else mat('gelb','#ffb92e',.42,sub=.1,coat=.15)
    acc=mat('akzent','#ff6a1f',.38,coat=.4) if team=='hell' else mat('weiss','#ffffff',.4)
    kne=kne or (f,f);P=[]
    up=(neck-pel).normalized();ch=pel+(neck-pel)*.72
    P+=capsule(pel,ch,.135*k,.165*k)
    shs=[ch+up*.07*k+ls*s*.205*k for s in(1,-1)];hps=[pel+l*s*.1*k-up*.03 for s in(1,-1)]
    P+=capsule(shs[0],shs[1],.085*k,.085*k);P+=capsule(ch,neck+up*.05,.07*k,.06*k)
    hd=neck+up*.2*k+V(head);P.append(sph(hd,.165*k,sc=(1,1,1.08)));
    hs=[]
    for i in(0,1):
        e,h=ik(shs[i],hands[i],.31*k,.31*k,elb[i]);P+=capsule(shs[i],e,.075*k,.055*k);P+=capsule(e,h,.055*k,.045*k);P.append(sph(h+(h-e).normalized()*.05,.068*k));hs.append(h)
    sho=[]
    for i in(0,1):
        kn,an=ik(hps[i],feet[i],.45*k,.45*k,kne[i]);P+=capsule(hps[i],kn,.11*k,.078*k);P+=capsule(kn,an,.075*k,.052*k)
        td=V(toes[i] or f).normalized();dn=(an-kn).normalized();dn=(dn-td*dn.dot(td)).normalized()
        c=an+dn*.05*k;sh=blob(capsule(c-td*.06*k,c+td*.17*k,.075*k,.062*k)+capsule(an-dn*.03,c,.062*k,.07*k),acc,.014 if not sole else .009,4);sho.append(sh)
        if sole:
            # seen from close by: a white sole, a white toe line and laces
            sd=td.cross(dn).normalized();w=mat('sohle','#ffffff',.4,coat=.2);B=c+dn*.05
            P2=capsule(B-td*.07,B+td*.175,.07,.06);q=blob(P2,w,.008,3);c0=B+td*.05
            M=Matrix((td,sd,dn)).transposed().to_4x4();q.data.transform(Matrix.Translation(c0)@M@Matrix.Diagonal((1.04,1.1,.34,1))@M.inverted()@Matrix.Translation(-c0))
            for j in range(3):
                m0=c-dn*(.074-.007*j)+td*(.045+.036*j);tube([m0-sd*.036+dn*.012,m0-dn*.004,m0+sd*.036+dn*.012],.0075,w)
    blob(P,body,.017*k,7)
    sh=mat('hose','#12303b',.6) if team=='hell' else mat('hose2','#ffffff',.6);Q=capsule(pel+up*.1*k,pel-up*.02,.15*k,.16*k)
    for i in(0,1):
        kn,_=ik(hps[i],feet[i],.45*k,.45*k,kne[i]);d=(kn-hps[i])
        Q+=capsule(hps[i],hps[i]+d*.62,.128*k,.128*k)
    blob(Q,sh,.018*k,5)
    e=(f+V((0,-.6 if abs(f.y)<.5 else 0,look))).normalized();l=V((-e.y,e.x,0)).normalized()
    for q in(1,-1):
        eye=sph(hd+(e*.152+l*q*.058-V((0,0,.03)))*k,.023*k,mat('auge','#17242b',.2),sc=(1,1,1.5),seg=16)
    # the headband
    bpy.ops.mesh.primitive_torus_add(location=hd+V((0,0,.072*k)),major_radius=.15*k,minor_radius=.026*k,major_segments=48,minor_segments=16);o=bpy.context.object;o.scale=(1,1,1.3)
    o.rotation_mode='QUATERNION';o.rotation_quaternion=(up*.35+V((0,0,1))-e*.12).to_track_quat('Z','Y');put(o,acc);return hs
def ball(p,r=.17,rot=(20,25,15),v=None,spin=25):
    """v: the way it covers while the shutter is open"""
    p=V(p);kids=[];m=mat('ball','#ff7414',.45,coat=.15)
    if not m.get('b'):
        m['b']=1;n=m.node_tree;t=n.nodes.new('ShaderNodeTexVoronoi');t.inputs['Scale'].default_value=38;c=n.nodes.new('ShaderNodeTexCoord');b=n.nodes.new('ShaderNodeBump');b.inputs['Strength'].default_value=.18;b.inputs['Distance'].default_value=.01
        n.links.new(c.outputs['Object'],t.inputs['Vector']);n.links.new(t.outputs['Distance'],b.inputs['Height']);n.links.new(b.outputs['Normal'],n.nodes['Principled BSDF'].inputs['Normal'])
    o=sph(p,r,m,seg=64);R=Matrix.Rotation(math.radians(rot[2]),4,'Z')@Matrix.Rotation(math.radians(rot[1]),4,'Y')@Matrix.Rotation(math.radians(rot[0]),4,'X');o.matrix_world=Matrix.Translation(p)@R
    s=mat('naht','#2a1409',.6)
    for ax,off in(('Y',0),('X',0),('X',.62),('X',-.62)):
        bpy.ops.mesh.primitive_torus_add(major_radius=r*math.sqrt(1-off*off)*1.002,minor_radius=r*.028,major_segments=96,minor_segments=8);q=bpy.context.object
        L=Matrix.Rotation(math.pi/2,4,'X' if ax=='Y' else 'Y');q.matrix_world=Matrix.Translation(p)@R@Matrix.Translation(V((off*r,0,0)))@L;put(q,s);kids.append(q)
    if v:
        bpy.context.view_layer.update()
        for q in kids:w=q.matrix_world.copy();q.parent=o;q.matrix_parent_inverse=o.matrix_world.inverted();q.matrix_world=w
        o.rotation_mode='XYZ'
        for f,g in((0,-1),(2,1)):
            o.location=p+V(v)*g-V(v)*.5;o.rotation_euler.x+=math.radians(spin)*(f-0)*.5;o.keyframe_insert('location',frame=f);o.keyframe_insert('rotation_euler',frame=f)
        S.frame_set(1)
def tube(pts,r,m,taper=False,cyc=False,smooth=True):
    c=bpy.data.curves.new('c','CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=5;c.use_fill_caps=True;c.resolution_u=16
    s=c.splines.new('NURBS' if smooth and len(pts)>2 else 'POLY');s.points.add(len(pts)-1)
    for i,q in enumerate(pts):s.points[i].co=(*q,1);s.points[i].radius=(.03+.97*(i/(len(pts)-1))**1.1) if taper else 1
    if s.type=='NURBS':s.order_u=4 if len(pts)>3 else 3;s.use_endpoint_u=not cyc
    s.use_cyclic_u=cyc;o=bpy.data.objects.new('c',c);S.collection.objects.link(o);c.materials.append(m);return o
def trail(pts,r=.055,col='#ff8a3c',e=3.2):return tube(pts,r,mat('spur'+col,col,.5,emit=e),taper=True)
def hoop(p,yaw=180,board=True,r=.27,net=None):
    """p: middle of the ring; the board stands behind it, seen from the ring in the direction yaw"""
    p=V(p);y=math.radians(yaw);b=V((math.cos(y),math.sin(y),0));s=V((-b.y,b.x,0));o=mat('ring','#ff5a14',.3,coat=.5)
    bpy.ops.mesh.primitive_torus_add(location=p,major_radius=r,minor_radius=.022,major_segments=64);put(bpy.context.object,o)
    w=mat('netz','#ffffff',.7);n=9 if net else 12;lv=net or [(0,r),(-.13,r*.84),(-.26,r*.7),(-.38,r*.6),(-.47,r*.62)]
    for d in(1,-1):
        for i in range(n):tube([p+V((math.cos((i+d*j/2)*2*math.pi/n)*q,math.sin((i+d*j/2)*2*math.pi/n)*q,z)) for j,(z,q) in enumerate(lv)],.0085,w,smooth=False)
    if board:
        c=p+b*(r+.12);R=Matrix((s,b,V((0,0,1)))).transposed().to_4x4()
        def box(cn,sz,m,bev=.02):
            bpy.ops.mesh.primitive_cube_add(size=1);q=bpy.context.object;q.scale=sz;bpy.ops.object.transform_apply(scale=True);q.matrix_world=Matrix.Translation(cn)@R;v=q.modifiers.new('b','BEVEL');v.width=bev;v.segments=4;q.data.materials.append(m);return q
        Z=V((0,0,1));box(c+Z*.38+b*.03,(1.5,.05,1.0),mat('brett','#f6f3ec',.25,coat=.5),.024)
        for cn,sz in((Z*.12,(.5,.02,.04)),(Z*.46,(.5,.02,.04)),(Z*.29-s*.23,(.04,.02,.34)),(Z*.29+s*.23,(.04,.02,.34))):box(c+cn-b*.002,sz,o,.004)
        box(p+b*(r+.05),(.14,.16,.05),o,.01)
def cyl(a,b,r,m,bev=.015):
    a,b=V(a),V(b);bpy.ops.mesh.primitive_cylinder_add(vertices=64,radius=r,depth=(b-a).length,location=(a+b)/2);o=bpy.context.object;o.rotation_mode='QUATERNION';o.rotation_quaternion=(b-a).to_track_quat('Z','Y')
    v=o.modifiers.new('b','BEVEL');v.width=bev;v.segments=4;put(o,m);return o
def strip(a,b,w=.05,e=.55):
    a,b=V(a),V(b);bpy.ops.mesh.primitive_plane_add(size=1,location=(a+b)/2+V((0,0,.004)));o=bpy.context.object;o.scale=((b-a).length+w,w,1);o.rotation_euler=(0,0,math.atan2(b.y-a.y,b.x-a.x));put(o,mat('linie','#ffffff',.5,emit=e))
def area(p,to,size,power,col='#ffffff'):
    d=bpy.data.lights.new('a','AREA');d.size=size;d.energy=power;d.color=srgb(col)[:3];o=bpy.data.objects.new('a',d);S.collection.objects.link(o);o.location=p;o.rotation_euler=(V(to)-V(p)).to_track_quat('-Z','Y').to_euler();o.visible_glossy=True;return o
def noglint():
    for o in S.objects:
        if o.type=='LIGHT':o.visible_glossy=False
def stage(cam=(0,-3.7,.6),to=(0,0,.95),lens=35,roll=0,line=True,bg='#1f6479',floor='#184b5c',focus=None,f=1.6):
    m=mat('boden',floor,.24,coat=.25);bpy.ops.mesh.primitive_plane_add(size=80);put(bpy.context.object,m)
    w=mat('wand',bg,.95);bpy.ops.mesh.primitive_plane_add(size=80,location=(0,8,0),rotation=(math.pi/2,0,0));put(bpy.context.object,w)
    if line:
        l=mat('linie','#ffffff',.5,emit=.55);bpy.ops.mesh.primitive_torus_add(location=(0,3.6,.0),major_radius=4.4,minor_radius=.05,major_segments=160);o=bpy.context.object;o.scale=(1,1,.12);put(o,l)
    # the lights of the hall, far away and out of focus
    for x,z,e,c in((-5.2,4.4,16,'#fff1d6'),(-2.9,4.9,20,'#fff1d6'),(-.4,4.6,16,'#d8f4ff'),(2.2,5.0,20,'#fff1d6'),(4.7,4.5,16,'#fff1d6'),(-6.6,2.9,9,'#ffb070'),(6.4,3.1,9,'#ffb070')):sph((x,7.6,z),.15,mat('licht'+c+str(e),c,.5,emit=e),seg=16)
    wd=bpy.data.worlds.new('w');S.world=wd;wd.use_nodes=True;wd.node_tree.nodes['Background'].inputs[0].default_value=srgb('#5d9fb3');wd.node_tree.nodes['Background'].inputs[1].default_value=.42
    for q in(area((-3.0,-3.4,4.6),(0,0,1),1.8,820,'#fff4e8'),area((3.4,2.6,3.0),(0,0,1.1),1.2,620,'#ff9a55'),area((-3.6,2.6,2.6),(0,0,1.2),1.2,330,'#9fe4ff'),area((0,4.6,5.2),(0,8,1.8),1.6,620,'#a8ecff')):q.visible_glossy=False
    c=bpy.data.cameras.new('c');c.lens=lens;c.dof.use_dof=True;c.dof.aperture_fstop=f;c.dof.focus_distance=focus or (V(to)-V(cam)).length
    o=bpy.data.objects.new('c',c);S.collection.objects.link(o);o.matrix_world=Matrix.Translation(cam)@(V(to)-V(cam)).to_track_quat('-Z','Y').to_matrix().to_4x4()@Matrix.Rotation(math.radians(roll),4,'Z');S.camera=o
def render(name,w=640,spp=96):
    r=S.render;r.engine='CYCLES';S.cycles.device='CPU';S.cycles.samples=spp;S.cycles.use_denoising=True;S.cycles.max_bounces=6;r.use_motion_blur=True;r.motion_blur_shutter=.5;r.motion_blur_position='CENTER';r.resolution_x=w;r.resolution_y=w*3//4;r.threads_mode='FIXED';r.threads=int(os.environ.get('THR','4'))
    S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Punchy';S.view_settings.exposure=.5
    r.image_settings.file_format='PNG';r.filepath=f'{OUT}/{name}.png';bpy.ops.render.render(write_still=True)
