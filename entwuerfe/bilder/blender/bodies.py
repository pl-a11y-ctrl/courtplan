import bpy,addon_utils,numpy as np,collections,os
addon_utils.enable('bl_ext.user_default.mpfb',default_set=True)
from bl_ext.user_default.mpfb.services.humanservice import HumanService
from bl_ext.user_default.mpfb.services.targetservice import TargetService
U='/home/user/makehumancommunity/mpfb2/src/mpfb/data/targets/expression/units/caucasian/'
for x in list(bpy.data.objects): bpy.data.objects.remove(x)
# name: gender, muscle, weight, height, african, asian, caucasian
P={'m1':(1,.78,.45,.66,.8,.1,.1),'m2':(1,.72,.45,.62,.05,.1,.85),'m3':(1,.7,.45,.58,.1,.75,.15),
   'f1':(0,.68,.42,.60,.1,.1,.8),'f2':(0,.7,.44,.62,.8,.1,.1),'f3':(0,.66,.42,.55,.1,.7,.2)}
for k,(g,mu,we,he,af,az,ca) in P.items():
    d=TargetService.get_default_macro_info_dict()
    d.update(gender=g,age=.47,muscle=mu,weight=we,height=he,proportions=.8); d['race'].update(african=af,asian=az,caucasian=ca)
    o=HumanService.create_human(macro_detail_dict=d); o.name=k; r=HumanService.add_builtin_rig(o,'default'); r.name=k+'_rig'
    for t in sorted(os.listdir(U)): TargetService.load_target(o,U+t,weight=0,name='x_'+t.split('.')[0])
    print(k,[round(v,3) for v in o.dimensions],len(o.data.vertices),len(o.data.shape_keys.key_blocks))
o,r=bpy.data.objects['m1'],bpy.data.objects['m1_rig']
for b in r.data.bones:
    if not any(s in b.name for s in ('toe','.R','oris','levator','special','tongue','risor','tempor','orbic','oculi')): print(b.name,b.parent.name if b.parent else None,[round(v,3) for v in b.head_local],[round(v,3) for v in b.tail_local])
print([(m.name,m.type) for m in o.modifiers],[u.name for u in o.data.uv_layers],len(o.data.polygons))
G={g.index:g.name for g in o.vertex_groups}; co=np.array([v.co for v in o.data.vertices]); L=collections.defaultdict(list)
for v in o.data.vertices:
    for g in v.groups:
        n=G[g.group]
        if n=='body' or n.startswith('helper'): L[n].append(v.index)
for n,i in L.items(): print(n,len(i),co[i].min(0).round(3),co[i].max(0).round(3))
bpy.ops.wm.save_as_mainfile(filepath='/tmp/claude-0/s/097238596700/scratchpad/bodies.blend')
