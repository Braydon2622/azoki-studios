# python pack.py w|t: the renders in out/ become the small pictures the page loads, in assets/desk/.
# It prints kz. That number is k for this layout in js/desk/room.js.
import sys,os,numpy as np; from view import load; from PIL import Image, ImageFilter
os.chdir(os.path.dirname(os.path.abspath(__file__))); K=sys.argv[1]; SRC='out'; FULL=dict(w='wide',t='tall')[K]; D='../../assets/desk/'
z=[load(f'{SRC}/{K}_z{i}.exr') for i in range(6)]; up=lambda a:a if a.shape[0]>=dep.shape[0] else np.dstack([np.asarray(Image.fromarray(a[...,c]).resize((dep.shape[1],dep.shape[0]),Image.BICUBIC)) for c in range(3)]); dep=load(f'out/{K}_depth.exr')[...,0]; z=[up(a) for a in z]; mask=load(f'out/{K}_mask.exr').max(2); mask=np.clip(mask/2.6,0,1); lamp=up(load(f'{SRC}/{K}_lamp.exr'))
lamp=lamp*np.array([1,1.10,1.30]); Lm=lamp.max(2,keepdims=True); lamp=lamp*np.where(Lm>.45,(.45+.75*(1-np.exp(-(Lm-.45)/.75)))/np.maximum(Lm,1e-6),1)
out=mask<.02
g=[a.mean(2) for a in z]; M=max(np.percentile(a[out],99.8) for a in g); print('zone max',M,'lamp p',np.percentile(lamp[out],[50,90,99,99.9]))

# the figure's hair is green; warm light on a photo that is already lit turns it olive, so give the green back
L=dict(wide=(.56,.66,.085,-.088,16/9,-.405,1.225,.232),tall=(.80,.95,.245,0,.75,-.04,1.235,.215))[FULL]; eye,V,top,cx,asp,fx,fy,fh=L; HH,WW=mask.shape
fi=Image.open('textures/fig.png'); fw=fh*fi.width/fi.height; X=lambda t:int(((t-cx)/(V*asp)+.5)*WW); Y=lambda t:int((top-t)/V*HH)
x0,x1,y0,y1=X((fx-fw/2)/fy),X((fx+fw/2)/fy),Y((fh-eye)/fy),Y((0-eye)/fy); fa=np.asarray(fi.resize((x1-x0,y1-y0),Image.LANCZOS)).astype(float)
hair=np.clip((fa[...,1]-np.maximum(fa[...,0],fa[...,2]))/26,0,1)*(fa[...,3]/255); hair[int(hair.shape[0]*.3):]=0; hm=np.zeros((HH,WW)); hm[y0:y1,x0:x1]=hair; hm=hm[...,None]
z=[a*(1+hm*(np.array([.62,1.45,.62])-1)) for a in z]; lamp=lamp*(1+hm*(np.array([.42,1.12,.72])-1)); g=[a.mean(2) for a in z]
w=sum(z); s=w.sum(2,keepdims=True)+1e-5; chroma=w/s
def enc(x,k): return np.clip(1-np.exp(-np.maximum(x,0)*k),0,1)**(1/2.2)
kz=2.2/M; kl=1.9
rng=np.random.default_rng(1)
def save(a,n,q,**k):
    a=np.clip(a*255+rng.random(a.shape)-.0,0,255).astype('uint8'); im=Image.fromarray(a); im.save(D+f'{FULL}-{n}.webp',quality=q,method=6,**k); return im
inside=mask>.5
def fill(a):  # the hole behind the screen is never seen: flatten it so it costs nothing
    a=a.copy(); a[inside]=0; return a
save(np.dstack([enc(fill(g[i]),kz) for i in(0,1,2)]),'top',86); save(np.dstack([enc(fill(g[i]),kz) for i in(3,4,5)]),'low',86)
save(fill(enc(lamp,kl)),'lamp',84); c=save(np.clip(fill(chroma),0,1),'ink',80)
save(mask,'mask',88)
near,far=.85,1.75; d=np.clip((1/np.clip(dep,.3,9)-1/far)/(1/near-1/far),0,1); im=Image.fromarray((d*255).astype('uint8')).filter(ImageFilter.MaxFilter(5)); im=im.resize((im.width//2,im.height//2)); im.save(D+f'{FULL}-deep.webp',quality=92,method=6)
print(K,'kz',round(float(kz),4),'kl',round(float(kl),4),z[0].shape)
