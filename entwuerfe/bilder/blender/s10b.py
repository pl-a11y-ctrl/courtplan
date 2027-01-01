import sys; sys.path.insert(0,'.')
from human import *
w,spp,out=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3]
start(); gym()
hoop(0,face=1,net=False); B=drawnet('shot'); ball(B,(math.radians(20),math.radians(35),math.radians(40)))
X,Y=-.62,3.1
q=Player('m2','white','short').mocap('124_05',417,air=.3); q.fingers('L'); q.fingers('R',(35,30,15)); q.look((.3,3,3.2),.8); q.finish((X,Y,0),0)
p=lambda x,y,z:(X+x,Y+y,.28+z)
rig((0,0,2.8),.42); light('SPOT',(X-2.6,Y-2.2,3.6),p(0,0,1.4),700,WARM,.3,spot_size=math.radians(50),spot_blend=1); light('SPOT',(X+2,Y+2.4,3.4),p(0,0,1.4),500,COOL,.3,spot_size=math.radians(50),spot_blend=1)
light('AREA',(.5,-1.3,1.7),(0,0,2.8),34,WARM,.5)
camera((.17,-1.18,1.82),(-.09,0,2.36),25,5,focus=(0,-.1,2.75),f=.7)
render(out,w,spp)
