import sys, numpy as np
from PIL import Image
a=np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(float)/255; h,w=a.shape[:2]
y,x=np.mgrid[0:h,0:w]; x=x/w; y=y/h
m=np.ones((h,w))
for cx in (0,1): 
    d=np.hypot((x-cx)/.42,(y-1)/.42); t=np.clip(1-d,0,1); m*=1-.72*(t*t*(3-2*t))
m*=1-.22*np.clip(np.hypot(x-.5,y-.5)/.7,0,1)**2.5
a*=m[...,None]; a+=np.random.default_rng(1).normal(0,.009,(h,w,1))
Image.fromarray((np.clip(a,0,1)*255).round().astype('uint8')).save(sys.argv[2],quality=94)
