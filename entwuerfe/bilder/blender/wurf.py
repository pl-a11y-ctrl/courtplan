import sys; sys.path.insert(0,'.')
from gym import *
w,spp,out=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3]
start(); gym()
ob=set(bpy.data.objects); hoop(0,face=1)
for o in set(bpy.data.objects)-ob:            # replace the resting net by a bulging one
    if o.type=='CURVE' and o.data.materials[0].name.startswith('net'): bpy.data.objects.remove(o)
zb=3.05-.33; ball((.012,.0,zb),(math.radians(20),math.radians(35),math.radians(40)))
nm=mat('cord',(.86,.86,.83,1),.85); n=12
base=lambda d: np.interp(d,[0,.09,.18,.27,.36,.45],[.226,.185,.158,.138,.122,.128])
def P(ang,d):
    dz=-d+.33; r=base(d)
    if abs(dz)<R+.01: r=max(r,math.sqrt(max((R+.005)**2-dz*dz,0))+.003)
    r+=.022*math.exp(-((d-.33)/.09)**2); sw=.012*(d/.45)**2
    return (.012*min(1,d/.2)+r*math.cos(ang)+sw,r*math.sin(ang),3.045-d+.012*math.sin(3*ang)*(d/.45))
for k in range(n):
    for s in (1,-1): tube([P((k+s*t*2.5)*2*math.pi/n,t*.45) for t in np.linspace(0,1,40)],.0034,nm)
    for j in range(1,6):
        a=(k+(j%2)*.5)*2*math.pi/n; bpy.ops.mesh.primitive_uv_sphere_add(segments=10,ring_count=6,radius=.0062,location=P(a,j*.09)); bpy.context.object.data.materials.append(nm)
# shooter, far out of focus: tapered limbs fused by a remesh
def limb(m,segs,name):
    vs=[];
    for a,b,r1,r2 in segs:
        a,b=Vector(a),Vector(b); c=max(2,int((b-a).length/.012))
        for i in range(c+1): vs.append((a.lerp(b,i/c),r1+(r2-r1)*i/c))
    mb=bpy.data.metaballs.new(name); mb.resolution=.02; mb.render_resolution=.02; mb.threshold=.1
    for p,r in vs[::2]:
        e=mb.elements.new(); e.co=p; e.radius=r*1.25
    o=bpy.data.objects.new(name,mb); bpy.context.collection.objects.link(o); mb.materials.append(m); return o
skin=mat('skin',lin('#8a5a3c'),.45,Subsurface_Weight=.1); wht=mat('jersey',(.8,.81,.82,1),.85); hair=mat('hair',(.012,.009,.008,1),.6)
X,Y,Z=-.62,3.1,.42
p=lambda x,y,z:(X+x,Y+y,Z+z)
# faces the basket (-y)
parts=[limb(skin,[(p(0,-.02,1.66),p(0,-.03,1.76),.085,.10),(p(0,0,1.45),p(0,0,1.62),.055,.055),
 (p(-.19,0,1.43),p(-.24,-.20,1.66),.058,.045),(p(-.24,-.20,1.66),p(-.19,-.36,1.90),.043,.030),(p(-.19,-.37,1.91),p(-.18,-.49,1.86),.032,.018),
 (p(.19,0,1.42),p(.27,-.19,1.50),.055,.044),(p(.27,-.19,1.50),p(.17,-.33,1.70),.042,.030),(p(.17,-.33,1.70),p(.15,-.36,1.80),.032,.02),
 (p(-.1,-.02,.55),p(-.1,.06,.12),.058,.04),(p(.1,-.02,.55),p(.11,.08,.12),.058,.04)],'body'),
 limb(wht,[(p(0,0,.98),p(0,0,1.32),.135,.165),(p(-.13,0,1.38),p(.13,0,1.38),.085,.085),(p(-.09,0,.92),p(-.1,-.02,.56),.115,.095),(p(.09,0,.92),p(.1,-.02,.56),.115,.095),(p(-.1,.06,.1),p(-.1,-.08,.0),.05,.04),(p(.11,.08,.1),p(.11,-.06,.0),.05,.04)],'kit'),
 limb(hair,[(p(0,.02,1.80),p(0,.05,1.74),.10,.095)],'hair')]
rig((0,0,2.8),.42); light('SPOT',(X-2.6,Y-2.2,3.6),p(0,0,1.4),700,WARM,.3,spot_size=math.radians(50),spot_blend=1); light('SPOT',(X+2,Y+2.4,3.4),p(0,0,1.4),500,COOL,.3,spot_size=math.radians(50),spot_blend=1)
light('AREA',(.5,-1.3,1.7),(0,0,2.8),34,WARM,.5)
camera((.17,-1.18,1.82),(-.09,0,2.36),25,5,focus=(0,-.1,2.75),f=.5)
render(out,w,spp)
