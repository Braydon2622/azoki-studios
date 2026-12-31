# python pack_extra.py foot|wood: the footer picture or the desk seen from above, from out/ to assets/desk/
import os,sys,numpy as np; from view import load; from PIL import Image
os.chdir(os.path.dirname(os.path.abspath(__file__)))
def tone(a,k): return np.clip(1-np.exp(-np.maximum(a,0)*k),0,1)**(1/2.2)
n=sys.argv[1]; k,m,q=dict(foot=(1.8,1,82),wood=(5.05,.916,74))[n]; a=tone(load(f'out/{n}.exr'),k)*m
Image.fromarray(np.clip(a*255+np.random.default_rng(2).random(a.shape),0,255).astype('uint8')).save(f'../../assets/desk/{n}.webp',quality=q,method=6)
