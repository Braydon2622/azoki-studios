# the footer: the wordmark as painted blocks on the same desk, the fish bowl standing in for the O
import sys,os,math
sys.argv=['x','--lay','wide','--mode','none','--scale','1','--spp','1','--out','x']
os.chdir(os.path.dirname(os.path.abspath(__file__))); src=open('desk.py').read()
def part(a,b): i=src.index(a); return src[i:src.index(b,i)]
exec(src[:src.index('# ---- wall')]); L['wall']=.62; L['dy']=.03
exec(part('# ---- wall','# ---- monitor'))
SC=float(os.environ.get('SC','1')); SPP=int(os.environ.get('SPP','90'))
f=bpy.data.fonts.load(os.environ.get('INTER','/usr/share/fonts/opentype/inter/')+'Inter-Bold.otf')
m_l,_=mat('letters',(.66,.63,.58),.5,Coat_Weight=.15); H=.17
def letter(ch,x,rot=0,y=0):
    c=bpy.data.curves.new(ch,'FONT'); c.body=ch; c.font=f; c.size=H/.727; c.extrude=.022; c.bevel_depth=.0022; c.bevel_resolution=3; c.align_x='CENTER'; o=bpy.data.objects.new(ch,c); o.location=(x,y,.0022); o.rotation_euler=(math.pi/2,0,rot); C.objects.link(o); c.materials.append(m_l); return o
letter('A',-.335,.05); letter('Z',-.183,-.05); letter('K',.205,.05,.004); letter('I',.318,-.08)
L['bowl']=(.005,0)
b_=part('# ---- the bowl','# ---- camera'); b_=b_.replace('R=.076','R=.098').replace('r=.050*math','r=.062*math').replace('range(420)','range(620)').replace('.0085+random.random()*.013','.010+random.random()*.016')
exec(b_)
def area(loc,rot,sx,sy,e,col):
    l=bpy.data.lights.new('a','AREA'); l.shape='RECTANGLE'; l.size=sx; l.size_y=sy; l.energy=e; l.color=col; o=bpy.data.objects.new('a',l); o.location=loc; o.rotation_euler=rot; C.objects.link(o); return o
l=bpy.data.lights.new('l','POINT'); l.energy=4.6; l.color=(1,.60,.28); l.shadow_soft_size=.035; o=bpy.data.objects.new('l',l); o.location=(-.50,-.20,.23); C.objects.link(o)
o=area((.75,-.35,.42),(0,0,0),.6,.34,1.5,(.16,.42,1.0)); o.rotation_euler=(Vector((.05,0,.08))-Vector(o.location)).to_track_quat('-Z','Y').to_euler()
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); C.objects.link(co); S.camera=co; co.location=(0,-1.5,.34); co.rotation_euler=(math.pi/2,0,0)
Wt=.66; asp=2.6; cam.sensor_fit='HORIZONTAL'; cam.sensor_width=36; cam.lens=36/Wt; cam.shift_y=(-.137)/Wt
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; bg=w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground'); bg.inputs[0].default_value=(.3,.42,.7,1); bg.inputs[1].default_value=.003
S.render.engine='CYCLES'; cy=S.cycles; S.render.resolution_x=int(1920*SC); S.render.resolution_y=int(738*SC); cy.samples=SPP; cy.adaptive_threshold=.02; cy.use_denoising=True; cy.max_bounces=12; cy.transmission_bounces=12; cy.caustics_refractive=True; cy.caustics_reflective=False; cy.blur_glossy=.6; cy.sample_clamp_indirect=3
S.view_settings.view_transform='Raw'; S.render.image_settings.file_format='OPEN_EXR'; S.render.image_settings.color_depth='32'; S.render.filepath=os.path.abspath('out/foot.exr'); bpy.ops.render.render(write_still=True); print('DONE foot')
