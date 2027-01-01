import sys; sys.path.insert(0,'.')
from gym import *
w,spp,out=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3]
start(); gym(); random.seed(4)
B=(0,0,R+.012); o=ball(B,tuple(math.radians(float(a)) for a in (sys.argv[4] if len(sys.argv)>4 else '50,-30,30').split(',')))
# slight blur: moving up with spin
s=bpy.context.scene; s.frame_set(1); r=o.rotation_euler.copy()
o.keyframe_insert('location',frame=0); o.keyframe_insert('rotation_euler',frame=0)
o.location.z+=.008; o.rotation_euler.x+=.012; o.keyframe_insert('location',frame=2); o.keyframe_insert('rotation_euler',frame=2)
s.render.use_motion_blur=True; s.render.motion_blur_shutter=.5
# dust thrown out from the contact point
d=mat('dust',(.95,.9,.82,1),.9)
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=1,location=(0,0,-5)); me=bpy.context.object.data; me.materials.append(d)
for i in range(2600):
    a=random.uniform(0,2*math.pi); q=abs(random.gauss(0,.22))+.07; p=bpy.data.objects.new('d',me); near=max(0,1-q/.6)
    p.location=(q*math.cos(a),q*math.sin(a),abs(random.gauss(0,.05+.10*q))+.002); k=random.choice([.00015,.0002,.0002,.0003,.00045])
    p.scale=(k,k,k); s.collection.objects.link(p)
h=bpy.data.materials.new('puff'); h.use_nodes=True; nt=h.node_tree; nt.nodes.clear(); L=nt.links
ou=nt.nodes.new('ShaderNodeOutputMaterial'); v=nt.nodes.new('ShaderNodeVolumeScatter'); L.new(v.outputs[0],ou.inputs['Volume']); tc=nt.nodes.new('ShaderNodeTexCoord')
n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=9; n.inputs['Detail'].default_value=5; n.inputs['Distortion'].default_value=1; L.new(tc.outputs['Object'],n.inputs[0])
le=nt.nodes.new('ShaderNodeVectorMath'); le.operation='LENGTH'; ms=nt.nodes.new('ShaderNodeVectorMath'); ms.operation='MULTIPLY'; ms.inputs[1].default_value=(2,2,2); L.new(tc.outputs['Object'],ms.inputs[0]); L.new(ms.outputs[0],le.inputs[0])
fa=nt.nodes.new('ShaderNodeMapRange'); fa.inputs[1].default_value=.25; fa.inputs[2].default_value=1; fa.inputs[3].default_value=1; fa.inputs[4].default_value=0; L.new(le.outputs['Value'],fa.inputs[0])
nr=nt.nodes.new('ShaderNodeMapRange'); nr.inputs[1].default_value=.48; nr.inputs[2].default_value=.75; nr.inputs[4].default_value=2.6; L.new(n.outputs[0],nr.inputs[0])
mu=nt.nodes.new('ShaderNodeMath'); mu.operation='MULTIPLY'; L.new(fa.outputs[0],mu.inputs[0]); L.new(nr.outputs[0],mu.inputs[1]); L.new(mu.outputs[0],v.inputs['Density'])
box((0,0,.0),(1.1,1.1,.26),h)
rig((0,0,.12),.5); light('SPOT',(-1.6,-1.7,1.1),(0,0,.14),75,WARM,.2,spot_size=math.radians(35),spot_blend=1); light('AREA',(1.3,.9,.7),(0,0,.14),32,COOL,.5)
camera((.16,-.60,.07),(.02,0,.165),28,5,focus=(0,-.09,.12),f=8)
render(out,w,spp)
