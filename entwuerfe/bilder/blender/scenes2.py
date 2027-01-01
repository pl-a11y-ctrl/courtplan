import sys; sys.path.insert(0,'.'); from human import *
w,spp,out,name=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3],sys.argv[4]; PRE=w<900
start(); (POSE or os.environ.get('AUDIT')) or gym(haze=0 if PRE else .012)
def hip(p): return p.J['upperleg01.L'].z
def two(p,B,fd=(0,1,.35),back=-.25,pole=.9,spread=7):
    p.hold('R',B,(1,back,-.15),(fd[0]-.1,fd[1],fd[2]),(pole,-.5,-.7),spread); p.hold('L',B,(-1,back,-.15),(fd[0]+.1,fd[1],fd[2]),(-pole,-.5,-.7),spread)
def free(p,*sd,curl=(18,30,20),spread=3):
    for s in sd: p.fingers(s,curl,spread)
def rel(p,sd,r,f,u):
    a=1 if sd=='R' else -1; h=p.h('upperarm01.'+sd); return (-h.x+a*r,-h.y+f,h.z+u)
def fill(t,frm,k=30,s=1.2): light('AREA',frm,t,k*1.9,WARM,s)
def move(ps,extra,cam,d=.45):
    e=bpy.data.objects.new('e',None); bpy.context.collection.objects.link(e); up()
    for o in [x for p in ps for x in p.out]+extra+[cam]: m=o.matrix_world.copy(); o.parent=e; o.matrix_world=m
    s=bpy.context.scene; s.frame_set(60); e.location=(0,d,0); e.keyframe_insert('location',frame=59); e.location=(0,-d,0); e.keyframe_insert('location',frame=61); 
    e.animation_data.action.layers[0].strips[0].channelbags[0].fcurves[1].keyframe_points[0].interpolation='LINEAR'; s.render.use_motion_blur=True; s.render.motion_blur_shutter=.5; s.frame_set(60)
def run(key,kit,hair,air=.0,lean=16,lead='R',knee=.0,arms=True,loc=(0,0,0),yaw=0,look=(0,8,1.6),shoe='#e9e9e4',mouth=0,fin=True):
    p=Player(key,kit,hair,shoe,mouth=mouth); H=hip(p); a=1 if lead=='R' else -1; o='L' if lead=='R' else 'R'
    p.root((0,0,H-.06+air),pitch=lean,yaw=6*a); p.spine(fwd=lean*.4,twist=-14*a)
    p.leg(lead,(.09*a,.30,H-.50+air+knee*.6),(.1*a,1,.35),(0,1,.12)); p.leg(o,(-.10*a,-.66+3.2*max(0,knee),.34-1.4*knee+air),(0,1,0),(0,.75,-1),bend=25)
    if arms:
        p.arm(o,rel(p,o,.03,.33,-.17),(-.4*a,-.5,-1),(.15*a,.6,.8),(a,0,0)); p.arm(lead,rel(p,lead,.07,-.14,-.39),(.35*a,-1,.1),(-.05*a,.7,-.7),(-a,0,0)); free(p,'L','R',curl=(35,45,30),spread=2)
    p.look(look)
    if fin: p.finish(loc,yaw)
    return p
def s_wurftechnik():
    p=Player('m2','white','short'); H=hip(p); U=p.J['head'].z
    p.root((0,-.04,H-.125),pitch=12); p.spine(fwd=0); p.leg('L',(-.15,-.04,.10),(-.1,1,0),(-.05,1,0)); p.leg('R',(.15,.05,.10),(.1,1,0),(.02,1,0))
    B=(.15,.33,U+.13); p.hold('R',B,(.12,-.72,-.62),(.05,-.35,1),(.35,.5,-1),spread=10); p.hold('L',B,(-1,.05,-.10),(.1,.25,1),(-.6,.5,-1),spread=7)
    p.look((0,10,2.75)); p.finish((0,0,0),180); W=p.w; ball(W(B),[math.radians(a) for a in (70,10,25)]); rig(W((.1,.2,U+.1)),1.0)
    camera(W((.46,-.52,U+.14)),W((.02,.6,U+.10)),27,5,focus=W((.13,.12,U+.13)),f=4)
def s_beinarbeit():
    p=Player('f2','white','bun'); H=hip(p); p.root((-.02,-.05,H-.23),pitch=30,yaw=-12); p.spine(fwd=12,twist=-10)
    p.leg('L',(-.26,-.05,.165),(-.45,1,0),(-.25,1,-.75),bend=36); p.leg('R',(.20,.58,.24),(.45,1,.1),(.10,1,.42))
    B=(-.18,.40,H-.06); two(p,B); p.look((.6,5,1.2)); p.finish(); ball(p.w(B),(1,.4,.3)); rig((0,-.2,.6),.75); fill((0,-.4,.3),(-1.2,-2,.5),14,.8)
    camera((.06,-1.75,.09),(.03,0,.70),24,6,focus=(-.1,-.45,.5),f=6.3)
def s_ballhandling():
    p=Player('m3','white','short'); H=hip(p); p.root((.10,-.14,H-.33),pitch=36,roll=-4); p.spine(fwd=14,twist=10,side=0)
    p.leg('R',(.42,-.05,.095),(.55,1,0),(.4,1,0)); p.leg('L',(-.52,.05,.12),(-.5,1,0),(-.4,1,-.2),bend=10)
    B=(-.66,.40,.50); p.hold('L',B,(.35,-.25,1),(-.8,.6,-.1),(-.4,-1,.3),spread=9,gap=.026); p.arm('R',(.46,.32,H-.02),(.8,-.6,-.4),(-.2,1,.2),(-.6,0,-1)); free(p,'R')
    p.look((0,6,1.3)); p.finish(); ball(p.w(B),(.4,1,.3)); rig((.2,0,.7),.75); fill((.1,0,.7),(-.8,-2.4,1.0),16)
    camera((.42,-1.70,.24),(.14,0,.66),26,6,focus=(0,-.3,.9),f=4)
def s_athletik():
    p=Player('f1','white','pony'); p.tail=V(0,-.6,.5); H=hip(p); Z=.52; p.root((0,-.08,H-.02+Z),pitch=34); p.spine(fwd=16)
    p.leg('L',(-.15,.12,H-.42+Z),(-.2,1,.4),(-.05,1,-.12)); p.leg('R',(.15,.16,H-.40+Z),(.2,1,.4),(.05,1,-.08))
    p.arm('L',(-.24,.52,H+.44+Z),(-.6,-.2,-1),(.05,.8,.6),(1,0,0)); p.arm('R',(.24,.50,H+.50+Z),(.6,-.2,-1),(-.05,.8,.6),(-1,0,0)); free(p,'L','R',curl=(20,30,20),spread=3)
    p.look((0,2.5,1.2)); p.finish((-.1,.35,0),38)
    m=mat('box',(.012,.030,.036,1),.55); o=box((.28,-.15,.31),(.76,.62,.62),m,(0,0,math.radians(38))); a=o.modifiers.new('b','BEVEL'); a.width=.02; a.segments=3
    rig((0,.1,1.2),.85); fill((0,.2,1.3),(.4,-2.8,1.2),22); camera((.30,-1.95,.62),(.05,.1,1.16),27,5,focus=(0,0,1.4),f=4)
def s_beweglichkeit():
    p=Player('f3','white','pony',brow=.2); p.tail=V(0,-.1,-1); H=hip(p); p.root((0,-.03,H-.44),pitch=32); p.spine(fwd=29,twist=-46)
    p.leg('R',(.13,.42,.095),(.15,1,.2),(0,1,0)); p.leg('L',(-.11,-.74,.17),(0,.6,-1),(0,.8,-1),bend=48)
    p.arm('R',(.26,.34,H+.62),(.3,-1,0),(0,.05,1),(1,.1,0),lift=.35); p.arm('L',(-.22,.42,.085),(-1,-.2,.2),(-.15,1,-.12),(0,-.2,-1)); free(p,'R',curl=(3,6,4),spread=3); free(p,'L',curl=(2,4,3),spread=5)
    p.look((2.2,2.2,1.7),.75); p.finish((-.1,0,0),76); rig((0,0,.8),.85); fill((.1,0,.7),(.8,-2.6,1.3),20); camera((.12,-1.95,.36),(.03,0,.72),27,4,focus=(.1,-.1,.9),f=4)
def s_aufwaermen():
    run('m3','white','short',air=.05,loc=(-1.7,3.2,0)); run('m1','white','buzz',air=.1,lead='L',loc=(1.55,3.9,0))
    p=run('f2','white','bun',air=.14,lean=5,knee=.12,loc=(0,0,0)); rig((0,0,1.1),.85); rig((0,3.5,1.1),.8); fill((0,0,1.2),(-.5,-2.8,1.3),22)
    camera((.32,-1.95,.38),(.0,0,1.03),26,5,focus=(0,-.25,1.3),f=2)
def s_dribbling():
    p=Player('m1','white','buzz'); H=hip(p); p.root((0,-.1,H-.27),pitch=42,roll=-8,yaw=4); p.spine(fwd=12,twist=-12)
    p.leg('R',(.16,.40,.10),(.2,1,.1),(.05,1,0)); p.leg('L',(-.14,-.80,.30),(-.1,.8,-.6),(0,.6,-1),bend=30)
    B=(-.42,.86,.17); p.arm('L',(-.38,.62,.60),(-.8,-.6,.1),(-.05,.85,-.45),(0,-.4,-1)); free(p,'L',curl=(8,14,10),spread=9)
    p.arm('R',(.40,.38,H+.02),(.9,-.6,-.1),(-.4,.9,.1),(-.5,0,-1)); free(p,'R'); p.look((0,6,1.1)); p.finish()
    ball(p.w(B),(.6,.4,1)); rig((0,-.2,.8),.8); fill((0,-.4,.8),(-1,-3,1),20); camera((.24,-2.05,.28),(.06,0,.76),25,6,focus=(.05,-.55,1.0),f=3.5)
def s_passen():
    p=Player('f1','white','pony'); p.tail=V(.3,-1,.1); H=hip(p); y=H+.36; p.root((0,.0,H-.12),pitch=10); p.spine(fwd=8)
    p.leg('R',(.13,.42,.10),(.15,1,0),(.05,1,0)); p.leg('L',(-.14,-.42,.17),(-.1,1,0),(0,.9,-.7),bend=30)
    p.arm('R',(.19,.62,y),(1,-.2,.1),(.12,1,-.12),(1,.35,0)); p.arm('L',(-.19,.62,y),(-1,-.2,.1),(-.12,1,-.12),(-1,.35,0)); free(p,'L','R',curl=(4,8,6),spread=6)
    p.look((0,6,1.35)); p.finish(); B=(0,.98,y-.15); o=ball(p.w(B),(1.2,.3,.2)); rig((0,-.3,1.3),.8); fill((0,-.3,1.4),(-.6,-2.8,1.7),22)
    camera((.12,-1.80,1.22),(.0,0,1.26),27,4,focus=(0,-.35,1.5),f=2.8)
def s_korbleger():
    hoop(.0,face=1); p=Player('m2','white','short'); H=hip(p); Z=.62; p.root((0,0,H+Z),pitch=-4,roll=-4); p.spine(fwd=-6,side=-8)
    p.leg('R',(.10,.24,H-.50+Z),(.1,1,.35),(0,1,-.2)); p.leg('L',(-.08,-.22,.16+Z),(0,1,0),(0,.35,-1))
    S=p.h('upperarm01.R'); B=(.24,.30,S.z+.80); p.hold('R',B,(-.05,-.35,-1),(0,.75,.4),(.6,-.6,-.2),spread=8,lift=.45); p.arm('L',(-.34,.34,H+.62+Z),(-.7,-.4,-.7),(.1,.7,.6),(.6,0,-.5)); free(p,'L')
    p.look((-.1,.9,3.3)); p.finish((.66,.50,0),0); print('ballz',p.w(B)); ball(p.w(B),(.5,.9,.2)); rig((.2,.4,2.5),1.0); fill((.2,.4,2.5),(-.3,-1.3,.8),30)
    camera((-.22,-1.30,.92),(.30,.40,2.22),24,6,focus=(.3,.4,2.4),f=4)
def s_verteidigung():
    p=Player('m3','petrol','short'); H=hip(p); p.root((0,-.12,H-.255),pitch=26); p.spine(fwd=12,twist=8)
    p.leg('L',(-.50,.02,.095),(-.5,1,0),(-.35,1,0)); p.leg('R',(.46,-.08,.13),(.5,1,0),(.4,1,-.2),bend=12)
    p.arm('R',(.26,.66,H+.18),(.7,-.4,-.7),(.05,.9,.5),(-.05,.5,-.9)); p.arm('L',rel(p,'L',.36,.24,-.18),(-.3,-.8,-.6),(-.7,.6,.4),(.1,1,.1)); free(p,'L','R',curl=(6,14,10),spread=9)
    p.look((.1,4,1.15)); p.finish(); rig((0,0,.9),1.0); fill((0,-.2,1),(.6,-2.6,1.1),24); camera((-.24,-1.72,.56),(-.02,0,.86),26,5,focus=(0,-.4,1.15),f=3.5)
def s_rebound():
    hoop(.72,face=-1); p=Player('m1','white','buzz'); H=hip(p); Z=.62; p.root((0,0,H+Z),pitch=0); p.spine(fwd=-8)
    p.leg('L',(-.20,-.28,.22+Z),(-.2,1,0),(0,.5,-1)); p.leg('R',(.20,-.12,.30+Z),(.2,1,0),(0,.5,-1))
    S=p.h('upperarm01.R'); B=(0,.07,S.z+.68); p.hold('R',B,(1,-.15,-.12),(-.1,.15,1),(1,.1,-.25),spread=9,lift=.4); p.hold('L',B,(-1,-.15,-.12),(.1,.15,1),(-1,.1,-.25),spread=9,lift=.4)
    p.look((B[0],B[1]+.25,B[2]+.3)); p.finish((0,-.05,0),0); print('ballz',p.w(B)); ball(p.w(B),(.3,.5,.8)); rig((0,0,2.7),1.0); fill((0,0,2.6),(.5,-1.8,4.0),26); light('SPOT',(-3,3,6),(0,.5,0),700,COOL,.5,spot_size=1.3,spot_blend=1)
    camera((.50,-1.12,3.72),(.03,.10,2.50),25,6,focus=(0,-.2,3.0),f=4)
def s_schnellangriff():
    p=run('m2','white','short',air=.03,lean=24,arms=False,fin=False); H=hip(p); B=(.33,.46,.74)
    p.hold('R',B,(-.05,-.5,1),(.05,1,-.2),(.7,-.9,.1),spread=9,gap=.03); p.arm('L',rel(p,'L',-.02,.35,-.10),(-.6,-.5,-.8),(.2,.7,.6),(1,0,0)); free(p,'L',curl=(30,40,25),spread=2); p.look((0,7,1.4)); p.finish((-.30,0,0),24)
    q=run('f2','white','bun',air=.06,lean=18,lead='L',loc=(1.15,1.25,0),yaw=20,look=(.3,5,1.4)); b=ball(p.w(B),(.4,.3,1)); rig((-.2,0,1),.85); rig((1.2,1.2,1.1),.5); fill((0,0,1.1),(-.3,-3,1.2),24)
    c=camera((.25,-2.05,.42),(.24,0,.90),26,6,focus=(-.25,-.3,1.3),f=3.5); move([p,q],[b],c)
def s_mannmann():
    p=Player('m1','white','buzz'); H=hip(p); p.root((0,-.05,H-.27),pitch=36,roll=6); p.spine(fwd=12,twist=8)
    p.leg('L',(-.16,.42,.10),(-.2,1,.1),(-.05,1,0)); p.leg('R',(.16,-.72,.28),(.1,.8,-.6),(0,.6,-1),bend=30); B=(.52,.46,.44)
    p.hold('R',B,(-.15,-.45,1),(.15,1,-.2),(.8,-.8,.1),spread=9,gap=.028); p.arm('L',rel(p,'L',.05,.34,-.20),(-.8,-.5,-.4),(.5,.9,.1),(.4,0,-1)); free(p,'L'); p.look((.2,6,1.1)); p.finish((-.36,-.1,0),6)
    q=Player('m3','petrol','short'); H=hip(q); q.root((0,-.12,H-.25),pitch=26); q.spine(fwd=10,twist=6); q.leg('L',(-.48,.0,.095),(-.5,1,0),(-.35,1,0)); q.leg('R',(.42,-.05,.13),(.5,1,0),(.4,1,-.2),bend=10)
    q.arm('R',(.52,.40,H-.05),(.6,-.7,-.4),(.2,.9,-.2),(.1,.5,-.8)); q.arm('L',(-.62,.30,H+.22),(-.4,-.8,-.6),(-.5,.7,.5),(.2,1,0)); free(q,'L','R',curl=(6,14,10),spread=8); q.look((1.2,1.4,.8)); q.finish((.42,.12,0),-22)
    ball(p.w(B),(.3,1,.4)); rig((0,0,.9),.95); fill((0,-.2,.9),(.3,-2.9,1.1),24); camera((.14,-2.15,.38),(.0,0,.80),25.5,6,focus=(-.1,-.4,1.0),f=4)
def s_zone():
    D=[('m1','buzz',-1.7,7.0),('f1','pony',1.6,7.1),('m2','short',-3.1,9.6),('f2','bun',0,10.1),('m3','short',3.0,9.7)]
    for i,(k,h,x,y) in enumerate(D):
        p=Player(k,'petrol',h); H=hip(p); p.root((0,-.1,H-.22),pitch=20); p.spine(fwd=8); p.leg('L',(-.42,0,.095),(-.4,1,0),(-.3,1,0)); p.leg('R',(.42,-.05,.095),(.4,1,0),(.3,1,0)); e=.06*(i%2)
        p.arm('L',rel(p,'L',.42,.14,-.12+e),(-.2,-.7,-1),(-.8,.4,.4),(.1,1,0)); p.arm('R',rel(p,'R',.42,.14,-.06-e),(.2,-.7,-1),(.8,.4,.4),(-.1,1,0)); free(p,'L','R'); p.look((x*-.4 if False else 0,5,1.3)); p.finish((x,y,0),math.degrees(math.atan2(-x*.55,y-3.6))) 
    p=Player('f3','white','pony'); H=hip(p); p.root((0,-.08,H-.16),pitch=22); p.spine(fwd=8); p.leg('L',(-.24,.10,.095),(-.3,1,0),(-.1,1,0)); p.leg('R',(.24,-.12,.095),(.3,1,0),(.1,1,0)); B=(.16,.36,H+.10); two(p,B); p.look((0,6,1.3)); p.finish((.1,4.2,0),200); ball(p.w(B),(.4,.4,.4))
    for x,y in ((-1.2,7.3),(1.5,8.8),(.1,4.4)): rig((x,y,1),1.15)
    light('SPOT',(-5,3,6.5),(0,8.5,.5),2600,WARM,.4,spot_size=1.2,spot_blend=1); camera((1.0,.7,3.5),(.05,7.3,.55),35,3,focus=(0,6.5,1),f=2.8)
def s_einwurf():
    line((-.25,-6,0),(-.25,14,0),.07)
    p=Player('m1','white','buzz'); H=hip(p); p.root((0,0,H-.05),pitch=-2); p.spine(fwd=4); p.leg('L',(-.13,.26,.10),(-.1,1,0),(0,1,0)); p.leg('R',(.14,-.30,.15),(.1,1,0),(0,.9,-.6),bend=26)
    U=p.B['head'].head.z; B=(0,.27,U+.42); p.hold('R',B,(1,-.35,-.25),(-.15,.35,1),(.8,.5,-.5),spread=8,lift=.4); p.hold('L',B,(-1,-.35,-.25),(.15,.35,1),(-.8,.5,-.5),spread=8,lift=.4); p.look((0,3,1.5)); p.finish((-1.0,.25,0),72)
    q=run('f1','white','pony',air=.02,lean=20,lead='R',arms=False,fin=False); H=hip(q); q.arm('R',(.36,.50,H+.46),(.6,-.3,-1),(.1,.7,.7),(-.1,.9,.3)); q.arm('L',(-.32,.50,H+.34),(-.6,-.3,-1),(0,.7,.7),(.1,.9,.3)); free(q,'L','R',curl=(6,14,10),spread=8); q.look((-.2,2,1.9)); q.finish((1.15,.75,0),-62)
    ball(p.w(B),(.6,.2,.9)); rig((-.8,.2,1.4),.75); rig((1.1,.7,1.1),.6); fill((0,.3,1.2),(.2,-3,1.3),28); camera((.12,-2.35,.72),(.05,.3,1.13),25,4,focus=(-.8,.1,1.7),f=4)
def s_spielform():
    for k,kit,h,x,yaw,sd,dz in (('f1','white','pony',-.50,62,'R',.52),('f2','petrol','bun',.50,-62,'L',.50)):
        p=Player(k,kit,h); p.tail=V(0,-.5,-.8); H=hip(p); a=1 if sd=='R' else -1; o='L' if sd=='R' else 'R'; p.root((0,0,H+dz),pitch=4,roll=-3*a); p.spine(fwd=-6,side=-7*a)
        p.leg(o,(-.12*a,.12,H-.42+dz),(-.1*a,1,.3),(0,1,-.4)); p.leg(sd,(.10*a,-.26,.18+dz),(0,1,0),(0,.4,-1))
        M=Matrix.Rotation(math.radians(-yaw),4,'Z'); BW=Vector((0,.12,2.74)); q=M@(BW-Vector((x,.12,0))); bl=Vector((-q.x,-q.y,q.z)); S=p.h('upperarm01.'+sd); s_=Vector((-S.x,-S.y,S.z)); d=(bl-s_).normalized(); t=bl-d*(R+.205)
        print('gap',k,(t-s_).length); p.arm(sd,t,(.6*a,-.6,0),d,(0,1,-.3),lift=.45); p.arm(o,(-.34*a,.34,H+.50+dz),(-.7*a,-.4,-.7),(0,.7,.5),(.5*a,0,-.6)); free(p,'L','R',curl=(4,8,5),spread=8); p.look((bl.x,bl.y,bl.z)); p.finish((x,.12,0),yaw)
    ball((0,.12,2.74),(.9,.3,.5)); rig((0,.1,2.2),1.0); fill((0,.1,2.2),(.2,-1.8,.6),34); camera((.12,-2.35,.62),(.0,.12,1.86),27,5,focus=(0,0,2.2),f=4)

def airlegs(p,up_sd,knee=(.26,-.50),trail=(-.26,-.80),rel_=True):
    for sd in 'LR':
        h=p.h('upperleg01.'+sd); a=1 if sd=='R' else -1; k=knee if sd==up_sd else trail
        p.leg(sd,(-h.x+.01*a,-h.y+k[0],h.z+k[1]),(.12*a,1,.35),(0,1,-.25) if sd==up_sd else (0,.5,-1))
def bl(p,B,r=(.5,.9,.3)): return ball(p.w(B),r)
def s_wurftechnik():
    p=Player('m2','white','short').mocap('124_05',386); a,b=p.wl('R'),p.wl('L'); H=p.B['head'].head.z
    B=(max(.10,a.x*.75),max(.26,(a.y+b.y)/2+.10),max(H+.16,a.z+.14)); p.hold('R',B,(.15,-.75,-.60),(.05,-.3,1),p.pole['R'],10,lift=.12); p.hold('L',B,(-1,.1,-.1),(.15,.2,1),p.pole['L'],7,lift=.12); p.look((0,10,3.2)); p.finish((0,0,0),180); W=p.w; bl(p,B,[math.radians(a) for a in (70,10,25)]); rig(W((.1,.2,H+.1)),1.0)
    camera(W((.52,-.62,H+.16)),W((.02,.6,H+.10)),27,5,focus=W((.13,.12,H+.13)),f=4)
def s_beinarbeit():
    p=Player('f2','white','bun').mocap('102_29',FR(309)); h=p.h('upperleg01.R'); p.leg('R',(-h.x+.10,-h.y+.60,.27),(.35,1,.2),(.12,1,.38)); h=p.h('foot.L'); p.leg('L',(-h.x,-h.y,.155),(-.35,1,0),(-.2,1,-.62),bend=32); a,b=p.wl('R'),p.wl('L'); B=tuple((a+b)/2+Vector((-.07,.05,.12))); two(p,B); p.look((.4,3.2,.8),.9); p.finish((0,0,0),PY('beinarbeit',0)); bl(p,B); rig((0,-.2,.6),.75); fill((0,-.4,.5),(-1.2,-2,.5),16,.8)
    camera((.06,-1.80,.09),(.03,0,.72),24,6,focus=(0,-.35,.5),f=6.3)
def s_ballhandling():
    p=Player('m3','white','short').mocap('06_13',FR(1580)); H=hip(p); b=p.B['root']; c=(p.h('upperleg01.L')+p.h('upperleg01.R'))/2; b.matrix=T(Vector((0,0,H-.27-c.z)))@b.matrix; up(); c.z=0; p.leg('R',(-c.x+.40,-c.y-.10,.10),(.55,1,0),(.4,1,0)); p.leg('L',(-c.x-.46,-c.y+.10,.10),(-.5,1,0),(-.35,1,0)); B=p.carry('L',(.15,-.15,1),(-.5,.9,-.15),.036,9); p.look((0,3.2,.75)); p.finish((-.1,0,0),PY('ballhandling',0)); bl(p,B); rig((.1,0,.7),.75); fill((.1,0,.7),(-.8,-2.4,1.0),18)
    camera((.40,-1.75,.26),(.06,0,.74),26,6,focus=(0,-.3,.9),f=4)
def s_athletik():
    p=Player('f1','white','pony'); p.tail=V(0,-.6,.5); H=hip(p); Z=.42; p.root((0,-.08,H-.02+Z),pitch=34); p.spine(fwd=16)
    p.leg('L',(-.15,.12,H-.42+Z),(-.2,1,.4),(-.05,1,-.12)); p.leg('R',(.15,.20,H-.44+Z),(.2,1,.4),(.05,1,-.08))
    p.pole={}; p.armsfrom('124_06',363,out=8,fore=22); free(p,'L','R',curl=(20,30,20),spread=3)
    p.look((0,2.5,1.2)); p.finish((-.1,.35,0),38)
    m=mat('box',(.012,.030,.036,1),.55); o=box((.28,-.15,.31),(.76,.62,.62),m,(0,0,math.radians(38))); a=o.modifiers.new('b','BEVEL'); a.width=.02; a.segments=3
    rig((0,.1,1.2),.85); fill((0,.2,1.3),(.4,-2.8,1.2),22); camera((.30,-1.95,.62),(.05,.1,1.16),27,5,focus=(0,0,1.4),f=4)
def s_aufwaermen():
    for k,h,f,l in (('m3','short',148,(-1.7,3.2,0)),('m1','buzz',154,(1.55,3.9,0))): q=Player(k,'white',h).mocap('49_04',f,mirror=k=='m1',air=.05).armsfrom('102_10',43 if k=='m1' else 32,mirror=k=='m1',out=14,fore=14); free(q,'L','R',curl=(30,40,25),spread=2); q.finish(l,0)
    p=Player('f2','white','bun').mocap('49_04',FR(162),air=.10); h=p.h('upperleg01.R'); p.leg('R',(-h.x+.01,-h.y+.34,h.z-.47),(.08,1,.35),(0,1,.05)); p.armsfrom('102_10',32,out=18,fore=20); free(p,'L','R',curl=(30,40,28),spread=2); p.look((0,4,1.0),.85); p.finish((0,0,0),PY('aufwaermen',14)); rig((0,0,1.1),.85); n0=set(bpy.data.objects); rig((0,3.5,1.1),.8); [setattr(o,'visible_volume_scatter',False) for o in set(bpy.data.objects)-n0]; fill((0,0,1.2),(-.5,-2.8,1.3),24)
    camera((.32,-2.0,.38),(.0,0,1.03),26,5,focus=(0,-.25,1.3),f=2)
def s_dribbling():
    p=Player('m1','white','buzz').mocap('102_13',FR(80)); sd='L' if p.wl('L').z<p.wl('R').z else 'R'; a=-1 if sd=='L' else 1; w=p.wl(sd); print('dribble hand',sd,w)
    p.arm(sd,(w.x,w.y+.10,w.z),p.pole[sd],(-.1*a,.85,-.5),(0,-.4,-1),0); free(p,sd,curl=(8,14,10),spread=9); free(p,'R' if sd=='L' else 'L'); p.look((0,3.5,.8)); w=p.wl(sd); B=(w.x+.10*a,w.y+.26,.17); p.finish((0,0,0),PY('dribbling',0))
    bl(p,B,(.6,.4,1)); rig((0,-.2,.8),.8); fill((0,-.4,.8),(-1,-3,1),22); camera((.24,-2.15,.28),(.04,0,.78),25,6,focus=(.05,-.5,1.0),f=3.5)
def s_passen():
    p=Player('f1','white','pony').mocap('102_29',479); p.tail=V(.3,-1,.1); p.armsfrom('15_12',2090); a_,b_=p.wl('R'),p.wl('L'); cx=(a_.x+b_.x)/2; f=(a_.y+b_.y)/2; y=(a_.z+b_.z)/2+.06
    U=.13; p.arm('R',(a_.x,a_.y,a_.z+U),p.pole['R'],(.22,1,.0),(.45,.25,-.85),0); p.arm('L',(b_.x,b_.y,b_.z+U),p.pole['L'],(-.22,1,.0),(-.45,.25,-.85),0); free(p,'L','R',curl=(4,8,6),spread=6)
    p.look((0,6,1.35)); p.finish((0,0,0),0); B=(cx-.02,f+.42,y+U-.25); bl(p,B,(1.2,.3,.2)); rig((0,-.3,1.3),.8); fill((0,-.3,1.4),(-.6,-2.8,1.7),24)
    camera((.05-cx,-2.05,1.42),(-cx+.03,0,1.16),27,4,focus=(0,-.35,1.5),f=2.8)
def s_korbleger():
    hoop(.0,face=1); p=Player('m2','white','short').mocap('124_06',FR(404),air=.52); airlegs(p,'R'); S=p.h('upperarm01.R'); sh=Vector((-S.x,-S.y,S.z)); B=tuple(sh+Vector((.05,.30,.70))); p.hold('R',B,(-.05,-.80,-.60),(0,-.25,1),(.7,.5,-.3),8,lift=.35); p.armsfrom('14_09',1226,'L'); free(p,'L'); p.look((B[0],B[1]+.3,B[2]+.3),.8); p.finish((.50+B[0],.16+B[1],0),0); print('ballz',p.w(B)); bl(p,B)
    rig((.2,.4,2.5),1.0); fill((.2,.4,2.5),(-.3,-1.3,.8),30); camera((-.22,-1.30,.92),(.30,.42,2.18),24,6,focus=(.4,.4,2.4),f=4)
def s_verteidigung():
    p=Player('m3','petrol','short').mocap('102_27',FR(48)); p.armsfrom(_E('C') or '102_23',FR2(101)); free(p,'L','R',curl=(8,16,12),spread=6)
    p.look((.1,3.5,1.0)); p.finish((.05,0,0),PY('verteidigung',0)); rig((0,0,.9),1.0); fill((0,-.2,1),(.6,-2.6,1.1),24); camera((-.20,-1.85,.52),(-.02,0,.80),25,5,focus=(0,-.35,1.1),f=3.5)
def s_rebound():
    hoop(.72,face=-1); p=Player('m1','white','buzz').mocap('14_09',2647,air=.50); airlegs(p,'R',(-.06,-.68),(-.34,-.74)); S=(p.h('upperarm01.L')+p.h('upperarm01.R'))/2; B=(-S.x,-S.y+.10,S.z+.60); p.hold('R',B,(1,-.15,-.12),(-.1,.15,1),(1,.1,-.25),9,lift=.4); p.hold('L',B,(-1,-.15,-.12),(.1,.15,1),(-1,.1,-.25),9,lift=.4)
    p.look((B[0],B[1]+.25,B[2]+.3)); p.finish((0,-.05,0),0); print('ballz',p.w(B)); bl(p,B); rig((0,0,2.7),1.0); fill((0,0,2.6),(.5,-1.8,4.0),26); light('SPOT',(-3,3,6),(0,.5,0),700,COOL,.5,spot_size=1.3,spot_blend=1)
    camera((.50,-1.12,3.80),(.03,.10,2.56),25,6,focus=(0,-.2,3.0),f=4)
def s_schnellangriff():
    p=Player('m2','white','short').mocap('102_05',FR(84),air=.03); w=p.wl('R'); B=p.carry('R',(0,-.35,1),(.05,1,-.2),.037,9,push=(.06,.16,-.06)); free(p,'L',curl=(30,40,25),spread=2); p.look((0,4,.9)); p.finish((-.30,0,0),PY('schnellangriff',20))
    q=Player('f2','white','bun').mocap('102_10',FR2(30),air=.05); free(q,'L','R',curl=(30,40,25),spread=2); q.look((.5,4,1.0)); q.finish((1.15,1.25,0),20); b=bl(p,B,(.4,.3,1)); rig((-.2,0,1),.85); rig((1.2,1.2,1.1),.5); fill((0,0,1.1),(-.3,-3,1.2),26)
    c=camera((.25,-2.15,.42),(.22,0,.90),26,6,focus=(-.25,-.3,1.3),f=3.5); move([p,q],[b],c)
def s_mannmann():
    p=Player('m1','white','buzz').mocap('102_13',FR(43),mirror=MI()); B=p.carry('R',(-.05,-.35,1),(.1,1,-.3),.036,9,push=(.02,.12,-.04)); free(p,'L'); p.look((.2,3.5,.8)); p.finish((-.36,-.1,0),PY('mannmann',6))
    q=Player('m3','petrol','short').mocap('102_27',FR2(106),mirror=True); q.armsfrom('102_28',468,mirror=True,out=12,fore=8); q.armsfrom('102_22',193,'L'); free(q,'L','R',curl=(8,16,12),spread=5); q.look((1.2,1.8,1.0),.85); q.finish((.50,.20,0),-22); bl(p,B); rig((0,0,.9),.95); fill((0,-.2,.9),(.3,-2.9,1.1),24); camera((.14,-2.20,.38),(.0,0,.80),25.5,6,focus=(-.1,-.35,1.0),f=4)
def s_zone():
    for k,h,x,y,c,f,m in (('m1','buzz',-1.7,7.0,'102_28',46,0),('f1','pony',1.6,7.1,'102_27',160,1),('m2','short',-3.1,9.6,'102_28',396,0),('f2','bun',0,10.1,'102_27',106,0),('m3','short',3.0,9.7,'102_28',202,1)):
        p=Player(k,'petrol',h).mocap(c,f,mirror=bool(m)); e=.05*m
        p.armsfrom(*{'m1':('102_22',193),'f1':('102_28',213),'m2':('102_27',129),'f2':('102_22',162),'m3':('102_23',111)}[k]); free(p,'L','R'); p.look((0,5,1.3)); p.finish((x,y,0),math.degrees(math.atan2(-x*.55,y-3.6)))
    p=Player('f3','white','pony').mocap('102_29',213); a,b=p.wl('R'),p.wl('L'); B=tuple((a+b)/2+Vector((.03,.08,0))); two(p,B); p.look((0,6,1.3)); p.finish((.1,4.2,0),190); bl(p,B)
    for x,y in ((-1.2,7.3),(1.5,8.8),(.1,4.4)): rig((x,y,1),1.15)
    light('SPOT',(-5,3,6.5),(0,8.5,.5),2600,WARM,.4,spot_size=1.2,spot_blend=1); camera((1.0,.7,3.5),(.05,7.3,.55),35,3,focus=(0,6.5,1),f=2.8)
def s_einwurf():
    line((-.25,-6,0),(-.25,14,0),.07)
    p=Player('m1','white','buzz').mocap('102_29',479); p.armsfrom('15_12',2606,lift=.4); U=p.B['head'].head; a_,b_=p.wl('R'),p.wl('L'); B=((a_.x+b_.x)/2,(a_.y+b_.y)/2+.05,max(U.z+.34,(a_.z+b_.z)/2+.08)); p.hold('R',B,(1,-.35,-.25),(-.15,.35,1),p.pole['R'],7,lift=.1); p.hold('L',B,(-1,-.35,-.25),(.15,.35,1),p.pole['L'],7,lift=.1); p.look((0,3,1.5)); p.finish((-1.05,.25,0),72)
    q=Player('f1','white','pony').mocap('102_10',FR2(30)); S=rel(q,'R',0,0,0); q.armsfrom('15_12',1880,out=6,fore=12); free(q,'L','R',curl=(8,16,12),spread=5); q.look((-.2,2,1.9)); q.finish((1.15,.75,0),-62)
    bl(p,B,(.6,.2,.9)); rig((-.8,.2,1.4),.75); rig((1.1,.7,1.1),.6); fill((0,.3,1.2),(.2,-3,1.3),28); camera((.12,-2.35,.72),(.05,.3,1.10),25,4,focus=(-.8,.1,1.7),f=4)
def s_spielform():
    for k,kit,h,x,yaw,sd,c,f,mi in (('f1','white','pony',-.50,62,'R','124_06',411,False),('f2','petrol','bun',.50,-62,'L','124_06',405,True)):
        p=Player(k,kit,h).mocap(c,f,mirror=mi,air=.45); airlegs(p,'L' if sd=='R' else 'R',(.20,-.50),(-.24,-.78)); p.tail=V(0,-.5,-.8); a=1 if sd=='R' else -1; o='L' if sd=='R' else 'R'
        M=Matrix.Rotation(math.radians(-yaw),4,'Z'); BW=Vector((0,.12,2.65)); q=M@(BW-Vector((x,.12,0))); b=Vector((-q.x,-q.y,q.z)); S=p.h('upperarm01.'+sd); s_=Vector((-S.x,-S.y,S.z)); d=(b-s_).normalized(); t=b-d*(R+.205)
        print('gap',k,(t-s_).length); p.arm(sd,t,(.6*a,-.6,0),d,(0,1,-.3),lift=.45); p.armsfrom('13_10' if a>0 else '14_09',1678 if a>0 else 1226,o,mirror=a<0); free(p,sd,curl=(4,8,5),spread=6); free(p,o); p.look((b.x,b.y,b.z),.9); p.finish((x,.12,0),yaw)
    ball((0,.12,2.65),(.9,.3,.5)); rig((0,.1,2.2),1.0); fill((0,.1,2.2),(.2,-1.8,.6),34); camera((.12,-2.35,.62),(.0,.12,1.86),27,5,focus=(0,0,2.2),f=4)
_E=os.environ.get
FR=lambda d:int(_E('F') or d)
FR2=lambda d:int(_E('F2') or d)
PY=lambda n,d:float(_E('Y') or d)
MI=lambda:bool(_E('M'))
globals()['s_'+name.replace('-','')]()
if name in ('zone','rebound'):
    for o in bpy.data.objects:
        if o.type=='LIGHT': o.visible_glossy=False
if os.environ.get('AUDIT'): contacts(); sys.exit()
POSE or render(out,w,spp)
