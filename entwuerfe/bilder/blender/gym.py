import bpy, math, random, numpy as np
from mathutils import Vector, Matrix
def lin(h):
    c=[int(h[i:i+2],16)/255 for i in (1,3,5)]
    return tuple(x/12.92 if x<.04045 else ((x+.055)/1.055)**2.4 for x in c)+(1,)
TEAL=lin('#2f6b7d'); ORANGE=lin('#e2662c')
R=.121
def mat(name,col=(.5,.5,.5,1),rough=.5,**k):
    m=bpy.data.materials.new(name); m.use_nodes=True
    b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=col; b.inputs['Roughness'].default_value=rough
    for a,v in k.items(): b.inputs[a.replace('_',' ')].default_value=v
    return m
def N(m,t,**k):
    n=m.node_tree.nodes.new(t)
    for a,v in k.items(): setattr(n,a,v)
    return n
def img(name,a,cs='Non-Color'):
    h,w=a.shape[:2]; i=bpy.data.images.new(name,w,h,float_buffer=True); i.colorspace_settings.name=cs
    if a.ndim==2: a=np.repeat(a[...,None],3,2)
    i.pixels.foreach_set(np.concatenate([a,np.ones((h,w,1))],2).astype('f').ravel()); i.pack(); return i
def seam_tex(w=4096):
    h=w//2; u=(np.arange(w)+.5)/w*2*np.pi-np.pi; v=(np.arange(h)+.5)/h*np.pi-np.pi/2
    u,v=np.meshgrid(u,v); x=np.cos(v)*np.cos(u); y=np.cos(v)*np.sin(u); z=np.sin(v)
    c2=(y*y-z*z)/np.maximum(y*y+z*z,1e-6)
    f=np.abs(x)-(.66-.17*c2)
    gy,gx=np.gradient(f,np.pi/h,2*np.pi/w); g=np.sqrt(gy**2+(gx/np.maximum(np.cos(v),.02))**2)
    d=np.minimum(np.minimum(np.abs(np.arcsin(x)),np.abs(np.arcsin(z))),np.abs(f)/np.maximum(g,.2))
    return d   # angular distance to nearest seam
def ball_mat():
    m=mat('ball',ORANGE,.5); nt=m.node_tree; L=nt.links; b=nt.nodes['Principled BSDF']
    tc=N(m,'ShaderNodeTexCoord'); t=N(m,'ShaderNodeTexEnvironment'); t.image=img('seams',np.clip(seam_tex()/.06,0,1)); L.new(tc.outputs['Object'],t.inputs[0])
    r=N(m,'ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.34; r.color_ramp.elements[1].position=.44; L.new(t.outputs[0],r.inputs[0])
    n=N(m,'ShaderNodeTexNoise'); n.inputs['Scale'].default_value=14; n.inputs['Detail'].default_value=6; L.new(tc.outputs['Object'],n.inputs[0])
    wear=N(m,'ShaderNodeMix',data_type='RGBA'); wear.inputs[6].default_value=lin('#dc5a20'); wear.inputs[7].default_value=lin('#f47c3a'); L.new(n.outputs[0],wear.inputs[0])
    mx=N(m,'ShaderNodeMix',data_type='RGBA'); mx.inputs[6].default_value=(.012,.010,.009,1); L.new(r.outputs[0],mx.inputs[0]); L.new(wear.outputs[2],mx.inputs[7]); L.new(mx.outputs[2],b.inputs['Base Color'])
    vo=N(m,'ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value=420; L.new(tc.outputs['Object'],vo.inputs[0])
    p=N(m,'ShaderNodeMapRange'); p.inputs[1].default_value=.15; p.inputs[2].default_value=.55; p.inputs[3].default_value=1; p.inputs[4].default_value=0; L.new(vo.outputs[0],p.inputs[0])
    mu=N(m,'ShaderNodeMath',operation='MULTIPLY'); L.new(p.outputs[0],mu.inputs[0]); L.new(r.outputs[0],mu.inputs[1])
    b1=N(m,'ShaderNodeBump'); b1.inputs['Distance'].default_value=.0007; b1.inputs['Strength'].default_value=.8; L.new(mu.outputs[0],b1.inputs['Height'])
    b2=N(m,'ShaderNodeBump'); b2.inputs['Distance'].default_value=.003; b2.inputs['Strength'].default_value=1; L.new(t.outputs[0],b2.inputs['Height']); L.new(b1.outputs[0],b2.inputs['Normal']); L.new(b2.outputs[0],b.inputs['Normal'])
    return m
def smooth(o):
    for p in o.data.polygons: p.use_smooth=True
def ball(loc,rot=(0,0,0),squash=1):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=128,ring_count=64,radius=R,location=loc); o=bpy.context.object; smooth(o)
    o.data.transform(Matrix.Rotation(rot[2],4,'Z')@Matrix.Rotation(rot[1],4,'Y')@Matrix.Rotation(rot[0],4,'X'))
    # texture follows own pattern through a rotated empty-free object: keep rotation on object
    o.data.transform((Matrix.Rotation(rot[2],4,'Z')@Matrix.Rotation(rot[1],4,'Y')@Matrix.Rotation(rot[0],4,'X')).inverted())
    o.rotation_euler=rot; o.data.materials.append(ball_mat()); return o
def box(loc,size,m,rot=(0,0,0)):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc,rotation=rot); o=bpy.context.object; o.scale=size; o.data.materials.append(m); return o
def tube(pts,r,m,cyc=False):
    c=bpy.data.curves.new('t','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=3
    s=c.splines.new('POLY'); s.points.add(len(pts)-1); s.use_cyclic_u=cyc
    for p,q in zip(s.points,pts): p.co=(*q,1)
    o=bpy.data.objects.new('t',c); bpy.context.collection.objects.link(o); c.materials.append(m); return o
def floor():
    bpy.ops.mesh.primitive_plane_add(size=60); o=bpy.context.object
    m=mat('floor',rough=.2,Coat_Weight=.6,Coat_Roughness=.06); nt=m.node_tree; L=nt.links; b=nt.nodes['Principled BSDF']
    tc=N(m,'ShaderNodeTexCoord')
    br=N(m,'ShaderNodeTexBrick',offset=.37,offset_frequency=2,squash=1); L.new(tc.outputs['Object'],br.inputs[0])
    for k,v in {'Scale':1,'Mortar Size':.0007,'Mortar Smooth':.3,'Brick Width':1.15,'Row Height':.057,'Bias':0}.items(): br.inputs[k].default_value=v
    br.inputs['Color1'].default_value=(0,0,0,1); br.inputs['Color2'].default_value=(1,1,1,1); br.inputs['Mortar'].default_value=(.4,.4,.4,1)
    mp=N(m,'ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1.6,38,1); L.new(tc.outputs['Object'],mp.inputs[0])
    # shift the grain per plank
    ad=N(m,'ShaderNodeVectorMath',operation='MULTIPLY_ADD'); ad.inputs[1].default_value=(37,11,5); L.new(br.outputs[0],ad.inputs[0]); L.new(mp.outputs[0],ad.inputs[2])
    g=N(m,'ShaderNodeTexNoise'); g.inputs['Scale'].default_value=3; g.inputs['Detail'].default_value=9; g.inputs['Roughness'].default_value=.62; g.inputs['Distortion'].default_value=.6; L.new(ad.outputs[0],g.inputs[0])
    c1=N(m,'ShaderNodeValToRGB'); e=c1.color_ramp.elements; e[0].position=.3; e[0].color=lin('#7a4d2a'); e[1].position=.72; e[1].color=lin('#c08a55'); L.new(g.outputs[0],c1.inputs[0])
    hv=N(m,'ShaderNodeHueSaturation'); L.new(c1.outputs[0],hv.inputs['Color'])
    mr=N(m,'ShaderNodeMapRange'); mr.inputs[3].default_value=.62; mr.inputs[4].default_value=1.12; L.new(br.outputs[0],mr.inputs[0]); L.new(mr.outputs[0],hv.inputs['Value'])
    dk=N(m,'ShaderNodeMix',data_type='RGBA'); dk.inputs[7].default_value=(.02,.012,.008,1); L.new(br.outputs['Fac'],dk.inputs[0]); L.new(hv.outputs[0],dk.inputs[6]); L.new(dk.outputs[2],b.inputs['Base Color'])
    s=N(m,'ShaderNodeTexNoise'); s.inputs['Scale'].default_value=5; s.inputs['Detail'].default_value=8; s.inputs['Roughness'].default_value=.7; L.new(tc.outputs['Object'],s.inputs[0])
    rr=N(m,'ShaderNodeMapRange'); rr.inputs[1].default_value=.3; rr.inputs[2].default_value=.7; rr.inputs[3].default_value=.13; rr.inputs[4].default_value=.36; L.new(s.outputs[0],rr.inputs[0]); L.new(rr.outputs[0],b.inputs['Roughness'])
    bu=N(m,'ShaderNodeBump',invert=True); bu.inputs['Distance'].default_value=.0006; bu.inputs['Strength'].default_value=.6; L.new(br.outputs['Fac'],bu.inputs['Height']); L.new(bu.outputs[0],b.inputs['Normal'])
    o.data.materials.append(m)
def line(a,b,w=.05):
    a,b=Vector(a),Vector(b); d=b-a; o=box((a+b)/2+Vector((0,0,.0006)),(d.length+w,w,.0008),bpy.data.materials.get('line') or mat('line',(.75,.76,.76,1),.28,Coat_Weight=.5),(0,0,math.atan2(d.y,d.x)))
def hoop(y,face=-1,z=3.05,net=True):
    """rim centre at (0,y,z); board behind it on the far side (+y if face=-1)"""
    met=mat('rim',lin('#c8431b'),.35,Metallic=.3); dark=mat('post',(.01,.02,.026,1),.4)
    tube([(.2286*math.cos(a),y+.2286*math.sin(a),z) for a in np.linspace(0,2*math.pi,64,endpoint=False)],.009,met,True)
    s=-face; by=y+s*.39
    gl=mat('board',(.55,.68,.74,1),.12,Alpha=.35); box((0,by,z+.38),(1.83,.03,1.07),gl)
    wh=mat('bl',(.8,.82,.82,1),.4)
    f=by-s*.02
    for (cx,cz,w,h) in [(0,z+.15,.61,.05),(0,z+.6,.61,.05),(-.28,z+.375,.05,.5),(.28,z+.375,.05,.5),(0,z-.14,1.83,.05),(0,z+.9,1.83,.05),(-.89,z+.38,.05,1.07),(.89,z+.38,.05,1.07)]: box((cx,f,cz),(w,.006,h),wh)
    box((0,(y+by)/2+s*.12,z-.02),(.12,.17,.05),met)
    tube([(0,by,z+.3),(0,by+s*1.2,z-.2),(0,by+s*1.7,0)],.07,dark)
    if net: drawnet('rest',(0,y,z-3.05))
def drawnet(kind,off=(0,0,0),r=.0030):
    import netsim; q=netsim.get(kind); m=mat('net',(.80,.80,.77,1),.85); P=q['P']+np.array(off); c=bpy.data.curves.new('net','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=3
    for ch in q['c']:
        s=c.splines.new('NURBS'); s.points.add(len(ch)-1); s.use_endpoint_u=True; s.order_u=4
        for p,k in zip(s.points,ch): p.co=(*P[k],1)
    o=bpy.data.objects.new('net',c); bpy.context.collection.objects.link(o); c.materials.append(m)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=8,radius=r*1.9,location=(0,0,-9)); me=bpy.context.object.data; me.materials.append(m)
    for p in P[:q['nk']]: k=bpy.data.objects.new('knot',me); k.location=p; bpy.context.collection.objects.link(k)
    hk=mat('hook',lin('#b53a17'),.4)
    for a in np.arange(12)*2*math.pi/12: tube([(.2286*math.cos(a)+off[0],.2286*math.sin(a)+off[1],3.046+off[2]),(.222*math.cos(a)+off[0],.222*math.sin(a)+off[1],3.034+off[2])],.003,hk)
    return None if q['b'] is None else tuple(Vector(q['b'])+Vector(off))
def light(kind,loc,target,power,col,size=1,**k):
    l=bpy.data.lights.new('l',kind); l.energy=power; l.color=col[:3]
    if kind=='AREA': l.size=size
    else: l.shadow_soft_size=size
    for a,v in k.items(): setattr(l,a,v)
    o=bpy.data.objects.new('l',l); o.location=loc; o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); bpy.context.collection.objects.link(o); return o
WARM=(1,.80,.60); COOL=(.22,.72,.95)
def gym(haze=.012):
    """room 18 x 30 m, view runs along +y"""
    floor(); wall=mat('wall',lin('#1d4552'),.75); dark=mat('dark',(.012,.026,.032,1),.6); pad=mat('pad',lin('#17404d'),.55)
    box((0,17,4),(20,.2,8),wall); box((-10,0,4),(.2,36,8),wall); box((10,0,4),(.2,36,8),wall); box((0,0,8.1),(20,36,.2),dark)
    for i in range(10): box((-9+i*2,16.8,1),(1.9,.12,2),pad)
    for y in range(-12,17,4): box((0,y,7.5),(20,.25,.5),dark)
    for r in range(4): box((-8.8+r*.0-(-.0)+(-.0),6,.3+r*.45),(2.4-r*.6,16,.12),dark)
    hoop(13.4)
    line((-7.5,15,0),(7.5,15,0)); line((-2.45,15,0),(-2.45,9.2,0)); line((2.45,15,0),(2.45,9.2,0)); line((-2.45,9.2,0),(2.45,9.2,0))
    em=mat('lamp'); b=em.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value=(.55,.88,1,1); b.inputs['Emission Strength'].default_value=9
    for x in (-6,-2,2,6):
        for y in (8,12,16): box((x,y,7.2),(.9,.22,.05),em)
    wm=mat('lampw'); b=wm.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value=(1,.66,.36,1); b.inputs['Emission Strength'].default_value=14
    for x in (-7.5,7.2): box((x,16.6,5.2),(.35,.05,.35),wm)
    light('AREA',(0,13,7),(0,16.9,2),420,COOL,5)
    w=bpy.data.worlds.new('w'); bpy.context.scene.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.02,.06,.08,1); w.node_tree.nodes['Background'].inputs[1].default_value=.25
    if haze:
        h=bpy.data.materials.new('haze'); h.use_nodes=True; nt=h.node_tree; nt.nodes.clear(); o=nt.nodes.new('ShaderNodeOutputMaterial'); v=nt.nodes.new('ShaderNodeVolumeScatter'); v.inputs['Density'].default_value=haze; v.inputs['Anisotropy'].default_value=.45; nt.links.new(v.outputs[0],o.inputs['Volume']); box((0,2,3.95),(19.5,29,7.85),h)
def rig(t,k=1):
    """key/rim relative to subject point t: identical directions in every picture"""
    x,y,z=t
    light('SPOT',(x-3.6,y-1.0,z+3.0),t,1500*k,WARM,.25,spot_size=math.radians(42),spot_blend=.8)
    light('SPOT',(x+2.8,y+4.2,z+2.6),t,1500*k,COOL,.3,spot_size=math.radians(50),spot_blend=.7)
    light('SPOT',(x-2.6,y+4.8,z+2.2),t,600*k,COOL,.3,spot_size=math.radians(45),spot_blend=.7)
def camera(loc,target,mm=28,tilt=4,focus=None,f=2.0):
    c=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',c); bpy.context.collection.objects.link(o); c.lens=mm; c.clip_start=.01
    o.location=loc; q=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y'); o.rotation_euler=(q.to_matrix()@Matrix.Rotation(math.radians(tilt),3,'Z')).to_euler()
    c.dof.use_dof=True; c.dof.aperture_fstop=f; c.dof.aperture_blades=9; c.dof.focus_distance=(Vector(focus or target)-Vector(loc)).length
    bpy.context.scene.camera=o; return o
def start():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def render(path,w=1600,spp=256,exposure=0):
    s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.device='CPU'; s.cycles.samples=spp; s.cycles.use_denoising=True; s.cycles.adaptive_threshold=.015; s.cycles.max_bounces=7; s.cycles.volume_bounces=0; s.cycles.sample_clamp_indirect=4
    s.render.resolution_x=w; s.render.resolution_y=w*3//4; s.view_settings.view_transform='AgX'; s.view_settings.look='AgX - Medium High Contrast'; s.view_settings.exposure=exposure
    s.render.image_settings.file_format='PNG'; s.render.filepath=path; bpy.ops.render.render(write_still=True)
