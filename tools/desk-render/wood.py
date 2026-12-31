# the desk top seen from above, under the lamp: the ground the rest of the page lies on
import os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
src=open('desk.py').read()
a=src.index('# ---- desk:'); b=src.index("box((0,L.get('dy'"); 
import bpy,math,random
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; C=bpy.context.collection
def mat(name,col=(.5,.5,.5),rough=.5,**k):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=rough
    for i,v in k.items(): b.inputs[i.replace('_',' ')].default_value=v
    return m,b
exec(src[a:b])
me=bpy.data.meshes.new('p'); me.from_pydata([(-2,-2.5,0),(2,-2.5,0),(2,2.5,0),(-2,2.5,0)],[],[(0,1,2,3)]); o=bpy.data.objects.new('p',me); o.data.materials.append(m_desk); C.objects.link(o)
def lamp(x,y,z,e,r=.05):
    l=bpy.data.lights.new('l','POINT'); l.energy=e; l.color=(1,.62,.33); l.shadow_soft_size=r; p=bpy.data.objects.new('l',l); p.location=(x,y,z); C.objects.link(p)
lamp(.62,-.42,.30,3.4); lamp(-.75,.95,.34,1.5)
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; bg=w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground'); bg.inputs[0].default_value=(.35,.42,.6,1); bg.inputs[1].default_value=.03
c=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',c); C.objects.link(co); S.camera=co; co.location=(0,0,2); c.type='ORTHO'; c.ortho_scale=2.1
S.render.engine='CYCLES'; S.cycles.samples=20; S.cycles.use_denoising=True; S.render.resolution_x=900; S.render.resolution_y=1350; S.view_settings.view_transform='Raw'; S.render.image_settings.file_format='OPEN_EXR'; S.render.filepath=os.path.abspath('out/wood.exr'); bpy.ops.render.render(write_still=True)
