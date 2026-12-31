# python view.py out/w_test.exr look.jpg 1.5: a render as an ordinary picture
import bpy,sys,numpy as np
from PIL import Image
def load(p):
    i=bpy.data.images.load(p); i.colorspace_settings.name='Non-Color'; w,h=i.size; a=np.empty(w*h*4,'f'); i.pixels.foreach_get(a); return a.reshape(h,w,4)[::-1,:,:3]
if __name__=='__main__':
    a=load(sys.argv[1])*float(sys.argv[3]) ; a=1-np.exp(-a); Image.fromarray((np.clip(a,0,1)**(1/2.2)*255).astype('uint8')).save(sys.argv[2],quality=90)
