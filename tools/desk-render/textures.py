# python textures.py /path/to/azoki-market/assets
# textures for the desk render: the figure cut out + a normal map puffed up from its outline, the resume sheet, the poster
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import numpy as np, sys, os
os.chdir(os.path.dirname(os.path.abspath(__file__))); S=os.path.join(sys.argv[1],'')
im=Image.open(S+'spin/s03.webp').convert('RGBA'); bb=im.getbbox(); print('fig bbox',bb)
im=im.crop(bb); a=np.asarray(im).astype(float)
al=a[...,3]/255
h=np.zeros_like(al)
A=Image.fromarray((al*255).astype('uint8'))
for r,w in((3,.25),(8,.35),(18,.6),(34,.6)):
    b=np.asarray(A.filter(ImageFilter.GaussianBlur(r))).astype(float)/255; h+=w*np.clip(b*2-1,0,1)**.5*r
lum=np.asarray(im.convert('L').filter(ImageFilter.GaussianBlur(2))).astype(float)/255; h+=lum*2
gy,gx=np.gradient(h); n=np.dstack([-gx,gy,np.ones_like(h)*.8]); n/=np.linalg.norm(n,axis=2,keepdims=True)
Image.fromarray(((n*.5+.5)*255).astype('uint8')).save('textures/fig_n.png'); Image.merge('RGBA',[c.point(lambda v:min(255,int(v*1.25+6))) for c in im.split()[:3]]+[im.split()[3]]).save('textures/fig.png'); print(im.size)
Image.open(S+'cl-scream.jpg').convert('RGB').resize((900,1200)).point(lambda v:min(255,int(v*1.45+8))).save('textures/poster.jpg',quality=88)
F=os.environ.get('INTER','/usr/share/fonts/opentype/inter/')
def f(n,s): return ImageFont.truetype(F+n,s)
p=Image.new('RGB',(1000,1414),(238,236,230)); d=ImageDraw.Draw(p)
d.text((90,90),'Braydon Hart',font=f('Inter-Bold.otf',92),fill=(20,20,24))
d.text((92,205),'Creative technologist, Metro Detroit',font=f('Inter-Regular.otf',36),fill=(60,60,66))
y=330; rng=np.random.default_rng(3)
for s in range(4):
    d.rectangle((92,y,92+rng.integers(190,300),y+18),fill=(30,30,34)); y+=52
    for l in range(4 if s else 3):
        d.rectangle((92,y,92+rng.integers(560,810),y+9),fill=(130,130,134)); y+=30
    y+=44
p.save('textures/paper.png')
