# python export.py [Ordner der gerenderten PNGs] – verkleinert auf 480 x 360 und schreibt src/app/drills/*.webp
import os,sys
from PIL import Image
here=os.path.dirname(os.path.abspath(__file__));src=sys.argv[1] if len(sys.argv)>1 else here+'/out';dst=here+'/../../src/app/drills/'
os.makedirs(dst,exist_ok=True)
NAME={'mann':'mann-mann','ball_':'ball'}
for f in sorted(os.listdir(src)):
    if f.endswith('.png'):
        n=f[:-4];p=dst+NAME.get(n,n)+'.webp';Image.open(os.path.join(src,f)).convert('RGB').resize((480,360),Image.LANCZOS).save(p,quality=80,method=6);print(p.split('/')[-1],os.path.getsize(p))
