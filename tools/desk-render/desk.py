# The room behind azokistudios.com: a night desk, path traced in Blender once per light. README.md says how to run it.
#   python desk.py -- --lay wide|tall --mode test|lights|aux|all --scale .8333 --spp 128 --out out/w_
# test    one quick picture with every light on, to look at while you move things
# lights  the lamp, then each of the six pieces of screen by itself
# aux     where the screen is, and how far away everything is
import bpy, sys, math, numpy as np, os, random
from mathutils import Vector
a=sys.argv; LAY=a[a.index('--lay')+1]; MODE=a[a.index('--mode')+1]; SC=float(a[a.index('--scale')+1]); SPP=int(a[a.index('--spp')+1]); OUT=a[a.index('--out')+1]
T=os.path.dirname(os.path.abspath(__file__))+'/textures/'
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene; C=bpy.context.collection
W=LAY=='wide'
# ---- layout, in metres. The camera sits at y=0 and looks along +y; the desk top is z=0
if W: L=dict(eye=.56,mon=(0,1.35),scr=(.75,.422),z0=.145,V=.66,top=.085,cx=-.088,asp=16/9,res=(1920,1080),wall=1.62,
  lamp=(-.612,1.12),fig=(-.405,1.225),kb=(0,1.015),mouse=(.27,1.03),bowl=(.437,1.17),paper=(-.33,.955,11),post=(.553,.378))
else: L=dict(eye=.80,mon=(0,1.35),scr=(.46,.5175),z0=.13,V=.95,top=.245,cx=0,asp=3/4,res=(1200,1600),wall=1.62,
  lamp=(-.205,1.165),fig=(-.04,1.235),kb=(.0,1.0),mouse=(.27,1.03),bowl=(.142,1.19),paper=(.40,1.09,-12),post=(.50,.60))
def mat(name,col=(.5,.5,.5),rough=.5,**k):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=rough
    for i,v in k.items(): b.inputs[i.replace('_',' ')].default_value=v
    return m,b
def add(o,m=None,smooth=False):
    if m: o.data.materials.append(m)
    if smooth:
        for p in o.data.polygons: p.use_smooth=True
    return o
def box(loc,size,m,bev=.002,seg=3,rot=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc,rotation=(0,0,rot)); o=bpy.context.object; o.scale=size; bpy.ops.object.transform_apply(location=False,rotation=False)
    if bev:
        md=o.modifiers.new('b','BEVEL'); md.width=bev; md.segments=seg; md.limit_method='ANGLE'
    return add(o,m,True)
def lathe(prof,loc,m,seg=96):
    vs=[];fs=[];n=len(prof)
    for i in range(seg):
        t=2*math.pi*i/seg
        for r,z in prof: vs.append((r*math.cos(t),r*math.sin(t),z))
    for i in range(seg):
        for j in range(n-1): fs.append((i*n+j,((i+1)%seg)*n+j,((i+1)%seg)*n+j+1,i*n+j+1))
    me=bpy.data.meshes.new('l'); me.from_pydata(vs,[],fs); me.validate(); o=bpy.data.objects.new('l',me); o.location=loc; C.objects.link(o); add(o,m,True)
    md=o.modifiers.new('w','WELD'); md.merge_threshold=1e-5
    return o
def smooth(p,k=6):
    out=[]
    for i in range(len(p)-1):
        p0,p1,p2,p3=p[max(i-1,0)],p[i],p[i+1],p[min(i+2,len(p)-1)]
        for j in range(k):
            t=j/k; out.append(tuple(max(0,.5*((2*b)+(-a_+c)*t+(2*a_-5*b+4*c-d)*t*t+(-a_+3*b-3*c+d)*t**3)) for a_,b,c,d in zip(p0,p1,p2,p3)))
    return out+[p[-1]]
def plane(w,h,loc,rot,m):
    me=bpy.data.meshes.new('p'); me.from_pydata([(-w/2,-h/2,0),(w/2,-h/2,0),(w/2,h/2,0),(-w/2,h/2,0)],[],[(0,1,2,3)]); uv=me.uv_layers.new()
    for i,c in enumerate(((0,0),(1,0),(1,1),(0,1))): uv.data[i].uv=c
    o=bpy.data.objects.new('p',me); o.location=loc; o.rotation_euler=rot; C.objects.link(o); return add(o,m)
def tex(m,b,path,inp='Base Color'):
    n=m.node_tree.nodes.new('ShaderNodeTexImage'); n.image=bpy.data.images.load(path); m.node_tree.links.new(n.outputs['Color'],b.inputs[inp]); return n
# ---- wall: plaster with a soft bump
m_wall,b=mat('wall',(.40,.385,.37),.9)
nt=m_wall.node_tree; no=nt.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=38; no.inputs['Detail'].default_value=8
bu=nt.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=.16; bu.inputs['Distance'].default_value=.004; nt.links.new(no.outputs[0],bu.inputs['Height']); nt.links.new(bu.outputs[0],b.inputs['Normal'])
plane(6,4,(0,L['wall'],1),(math.pi/2,0,0),m_wall)
# ---- desk: dark oiled oak, long grain
m_desk,b=mat('desk',(.1,.06,.035),.38,Coat_Weight=.25,Coat_Roughness=.22)
nt=m_desk.node_tree; tc=nt.nodes.new('ShaderNodeTexCoord'); mp=nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1.3,26,1)
nt.links.new(tc.outputs['Object'],mp.inputs[0]); n1=nt.nodes.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value=2.4; n1.inputs['Detail'].default_value=10; n1.inputs['Distortion'].default_value=1.1; nt.links.new(mp.outputs[0],n1.inputs['Vector'])
cr=nt.nodes.new('ShaderNodeValToRGB'); e=cr.color_ramp.elements; e[0].position=.32; e[0].color=(.038,.020,.011,1); e[1].position=.70; e[1].color=(.185,.105,.055,1); nt.links.new(n1.outputs[0],cr.inputs[0]); nt.links.new(cr.outputs[0],b.inputs['Base Color'])
bu=nt.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=.22; bu.inputs['Distance'].default_value=.002; nt.links.new(n1.outputs[0],bu.inputs['Height']); nt.links.new(bu.outputs[0],b.inputs['Normal'])
rr=nt.nodes.new('ShaderNodeMapRange'); rr.inputs['To Min'].default_value=.46; rr.inputs['To Max'].default_value=.27; nt.links.new(n1.outputs[0],rr.inputs[0]); nt.links.new(rr.outputs[0],b.inputs['Roughness'])
box((0,L.get('dy',1.0),-.02),(3.6,1.2,.04),m_desk,.004)
# ---- monitor
mx,my=L['mon']; sw,sh=L['scr']; z0=L['z0']; zc=z0+sh/2; bz=.009; ch=.014
m_blk,_=mat('blk',(.018,.018,.020),.42); m_met,_=mat('met',(.16,.16,.17),.34,Metallic=.9)
box((mx,my+.018,zc-ch/2+.001),(sw+2*bz,.034,sh+2*bz+ch),m_blk,.005,4)
box((mx,my+.06,zc),(.24,.07,.24),m_blk,.02,5)
box((mx,my+.10,zc*.55),(.055,.018,zc*1.1),m_met,.004)
box((mx,my+.055,.004),(.26,.19,.008),m_met,.003)
m_led,b=mat('led',(0,0,0),.5); 
# ---- light zones: six pieces of screen, each with the strip of bias light behind that edge
zones=[]
def emit(name,s):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); o=nt.nodes.new('ShaderNodeOutputMaterial'); e=nt.nodes.new('ShaderNodeEmission'); e.inputs['Strength'].default_value=s; nt.links.new(e.outputs[0],o.inputs[0]); m['e']=s; return m
def setE(m,on): [n for n in m.node_tree.nodes if n.type=='EMISSION'][0].inputs['Strength'].default_value=(m['e'] if on else 0)
for r in range(2):
    for c in range(3):
        ms=emit(f'scr{r}{c}',2.6); mb=emit(f'bias{r}{c}',20 if W else 17)
        x=mx+(c-1)*sw/3; z=zc+(.25-.5*r)*sh
        o=plane(sw/3,sh/2,(x,my-.0005,z),(math.pi/2,0,0),ms); o.visible_camera=False
        st=.012
        bx=[]
        zz=zc+(sh/2-.03)*(1 if r==0 else -1); bx.append(plane(sw/3-.02,st,(x,my+.0375,zz),(-math.pi/2,0,0),mb))
        if c!=1: bx.append(plane(st,sh/2-.02,(mx+(c-1)*(sw/2-.03),my+.0375,z),(-math.pi/2,0,0),mb))
        zones.append((ms,mb))
# ---- lamp: a small mushroom lamp in milk glass, on a turned base
lx,ly=L['lamp']; m_brass,_=mat('brass',(.42,.115,.03),.35)
lathe(smooth([(0.0001,0),(.052,0),(.056,.004),(.054,.009),(.02,.016),(.0125,.03),(.0115,.08),(.0125,.125),(.02,.135)]),(lx,ly,0),m_brass)
m_sh=bpy.data.materials.new('shade'); m_sh.use_nodes=True; nt=m_sh.node_tree; b=nt.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(.95,.72,.48,1); b.inputs['Roughness'].default_value=.25
tr=nt.nodes.new('ShaderNodeBsdfTranslucent'); tr.inputs[0].default_value=(1,.62,.32,1); mx_=nt.nodes.new('ShaderNodeMixShader'); mx_.inputs[0].default_value=.62; o=nt.nodes['Material Output']
nt.links.new(b.outputs[0],mx_.inputs[1]); nt.links.new(tr.outputs[0],mx_.inputs[2]); nt.links.new(mx_.outputs[0],o.inputs[0])
sh_=lathe(smooth([(.092,.118),(.0945,.123),(.088,.150),(.068,.176),(.038,.192),(.0001,.197)],8),(lx,ly,0),m_sh)
md=sh_.modifiers.new('s','SOLIDIFY'); md.thickness=.0025
pl=bpy.data.lights.new('bulb','POINT'); pl.energy=2.1; pl.color=(1,.70,.42); pl.shadow_soft_size=.022; po=bpy.data.objects.new('bulb',pl); po.location=(lx,ly,.142); C.objects.link(po)
# ---- the figure: the shop's own cut-out, standing up, with a normal map so the light wraps round it
fx,fy=L['fig']; fh=.232 if W else .215
im=bpy.data.images.load(T+'fig.png'); fw=fh*im.size[0]/im.size[1]
m_f,b=mat('fig',(.5,.5,.5),.48); nt=m_f.node_tree; t=nt.nodes.new('ShaderNodeTexImage'); t.image=im
tf=t; nt.links.new(t.outputs['Color'],b.inputs['Base Color']); nt.links.new(t.outputs['Alpha'],b.inputs['Alpha'])
t2=nt.nodes.new('ShaderNodeTexImage'); t2.image=bpy.data.images.load(T+'fig_n.png'); t2.image.colorspace_settings.name='Non-Color'; nm=nt.nodes.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value=1; nt.links.new(t2.outputs[0],nm.inputs['Color']); nt.links.new(nm.outputs[0],b.inputs['Normal'])
plane(fw,fh,(fx,fy,fh/2-.001),(math.pi/2,0,0),m_f)
# ---- keyboard
kx,ky=L['kb']; rk=-.03; m_case,_=mat('case',(.05,.05,.056),.4); m_k,_=mat('key',(.56,.54,.50),.55); m_k2,_=mat('key2',(.13,.135,.15),.55); m_k3,_=mat('key3',(.85,.24,.03),.5)
u=.019; box((kx,ky,.009),(u*16+.012,u*6.1+.014,.018),m_case,.005,4,rk)
rows=[[1]+[1]*12+[1,1,1],[1]*13+[2,1],[1.5]+[1]*12+[1.5,1],[1.75]+[1]*11+[2.25,1],[2.25]+[1]*10+[1.75,1,1],[1.25,1.25,1.25,6.25,1,1,1,1,1,1]]
def key(x,y,w,m,z):
    d=.0086; t=.0062; hx=w*u/2; X=hx-.0009; Y=d; X2=X-.0022; Y2=t+.0006; z1=z+.0085
    vs=[(-X,-Y,z),(X,-Y,z),(X,Y,z),(-X,Y,z),(-X2,-Y2,z1),(X2,-Y2,z1),(X2,Y2+.0008,z1),(-X2,Y2+.0008,z1)]
    me=bpy.data.meshes.new('k'); me.from_pydata(vs,[],[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]); o=bpy.data.objects.new('k',me); c,s=math.cos(rk),math.sin(rk)
    o.location=(kx+x*c-y*s,ky+x*s+y*c,0); o.rotation_euler=(0,0,rk); C.objects.link(o); md=o.modifiers.new('b','BEVEL'); md.width=.0013; md.segments=3; add(o,m,True)
for r,row in enumerate(rows):
    x=-8*u; y=(2.5-r)*u; tot=sum(row); 
    for i,w in enumerate(row):
        m=m_k; edge=(i==0 or i>=len(row)-(2 if r in(0,) else 1)) or r==5
        if edge and not(r==5 and w>6): m=m_k2
        if (r,i)==(0,0) or (r==3 and w==2.25): m=m_k3
        key(x+w*u/2*16/tot*tot/tot if False else x+w*u/2,y,w,m,.017+(5-r)*.0004); x+=w*u
# ---- mouse
if W:
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=24,location=(L['mouse'][0],L['mouse'][1],.004)); o=bpy.context.object; o.scale=(.031,.054,.030); o.rotation_euler=(0,0,-.1); add(o,m_k2,True)
# ---- the resume sheet
px,py,pr=L['paper']; m_p,b=mat('paper',(.8,.8,.8),.75); tex(m_p,b,T+'paper.png'); plane(.21,.297,(px,py,.0012),(0,0,math.radians(pr)),m_p)
# ---- the poster, taped to the wall
qx,qz=L['post']; m_q,b=mat('poster',(.8,.8,.8),.6); tex(m_q,b,T+'poster.jpg'); pw,ph=.305,.407
m_w,_=mat('margin',(.72,.70,.66),.7); plane(pw+.024,ph+.024,(qx,L['wall']-.0015,qz),(math.pi/2,0,.006),m_w); plane(pw,ph,(qx,L['wall']-.0022,qz),(math.pi/2,0,.006),m_q)
m_t,_=mat('tape',(.75,.62,.38),.6,Alpha=.8)
for sx,rz in((-1,.7),(1,-.7)): plane(.055,.017,(qx+sx*(pw/2+.004),L['wall']-.003,qz+ph/2+.004),(math.pi/2,rz,0),m_t)
# ---- the bowl
gx,gy=L['bowl']; R=.076
m_g,b=mat('glass',(1,1,1),0,Transmission_Weight=1,IOR=1.45); m_wa,b=mat('water',(.80,.95,.94),0,Transmission_Weight=1,IOR=1.33)
cz=R*.86
def arc(r,t0,t1,n=30): return [(max(1e-4,r*math.sin(t0+(t1-t0)*i/n)),cz-r*math.cos(t0+(t1-t0)*i/n)) for i in range(n+1)]
flat=lambda p,zf:[(r,max(z,zf)) for r,z in p]
outer=flat(arc(R,0,2.42),.0005); inner=flat(arc(R-.0028,0,2.42),.005)
rim=[(outer[-1][0]+.004,outer[-1][1]+.004),(outer[-1][0]+.0035,outer[-1][1]+.0065),(inner[-1][0]+.003,inner[-1][1]+.006)]
lathe(outer+rim+inner[::-1],(gx,gy,0),m_g,128)
wt=1.86; wr=arc(R-.0034,0,wt); wr=flat(wr,.0056); lathe(wr+[(1e-4,wr[-1][1])],(gx,gy,0),m_wa,128)
m_s,_=mat('gravel',(.5,.42,.32),.8); random.seed(4)
for i in range(420):
    r=.050*math.sqrt(random.random()); t=random.random()*6.283; s=.0028+random.random()*.0034
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=s,location=(gx+r*math.cos(t),gy+r*math.sin(t),.0085+random.random()*.013)); add(bpy.context.object,m_s,True)
# ---- camera
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); C.objects.link(co); S.camera=co; co.location=(0,0,L['eye']); co.rotation_euler=(math.pi/2,0,0)
Wt=L['V']*L['asp']; cam.sensor_fit='HORIZONTAL'; cam.sensor_width=36; cam.lens=36/Wt; cam.shift_x=L['cx']/Wt; cam.shift_y=(L['top']-L['V']/2)/Wt; cam.clip_start=.05
wd=bpy.data.worlds.new('w'); S.world=wd; wd.use_nodes=True; bg=wd.node_tree.nodes.get('Background') or wd.node_tree.nodes.new('ShaderNodeBackground'); bg.inputs[0].default_value=(.3,.42,.7,1)
S.render.engine='CYCLES'; cy=S.cycles; cy.seed=2; cy.device='CPU'; S.render.threads_mode='AUTO'; S.render.resolution_x,S.render.resolution_y=[int(v*SC) for v in L['res']]; S.render.resolution_percentage=100
cy.samples=SPP; cy.use_adaptive_sampling=True; cy.adaptive_threshold=.03; cy.use_denoising=True; cy.max_bounces=12; cy.transmission_bounces=12; cy.diffuse_bounces=4; cy.caustics_refractive=True; cy.caustics_reflective=False; cy.blur_glossy=.6; cy.sample_clamp_indirect=3
S.render.use_persistent_data=True
S.view_settings.view_transform='Raw'; S.render.image_settings.file_format='OPEN_EXR'; S.render.image_settings.color_depth='32'
def go(name): S.render.filepath=OUT+name+'.exr'; bpy.ops.render.render(write_still=True); print('DONE',name,flush=True)
def lights(zs,lamp,amb):
    for i,(a_,b_) in enumerate(zones): setE(a_,i in zs); setE(b_,i in zs)
    pl.energy=2.1 if lamp else 0; po.hide_render=not lamp; bg.inputs[1].default_value=amb
if MODE=='test':
    lights(range(6),True,.004); go('test')
elif MODE!='aux':
    lights([],True,.006); go('lamp')
    for i in range(6): lights([i],False,0); go(f'z{i}')
if MODE in('all','aux'):
    cy.use_denoising=False; cy.samples=32; cy.use_adaptive_sampling=False
    lights(range(6),False,0); cy.max_bounces=0
    for a_,b_ in zones: setE(b_,False)
    for o in bpy.data.objects:
        if o.data and getattr(o.data,'materials',None) and o.data.materials and o.data.materials[0].name.startswith('scr'): o.visible_camera=True
    go('mask')
    cy.samples=1; S.view_layers[0].use_pass_z=True; cy.pixel_filter_type='BOX'; 
    m=bpy.data.materials.new('z'); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); o=nt.nodes.new('ShaderNodeOutputMaterial'); e=nt.nodes.new('ShaderNodeEmission'); cd=nt.nodes.new('ShaderNodeCameraData'); nt.links.new(cd.outputs['View Z Depth'],e.inputs['Strength']); nt.links.new(e.outputs[0],o.inputs[0])
    # the figure keeps its outline in the depth picture
    nt=m_f.node_tree; b=nt.nodes['Principled BSDF']; tp=nt.nodes.new('ShaderNodeBsdfTransparent'); e2=nt.nodes.new('ShaderNodeEmission'); cd2=nt.nodes.new('ShaderNodeCameraData'); mxs=nt.nodes.new('ShaderNodeMixShader'); nt.links.new(cd2.outputs['View Z Depth'],e2.inputs['Strength']); nt.links.new(tf.outputs['Alpha'],mxs.inputs[0]); nt.links.new(tp.outputs[0],mxs.inputs[1]); nt.links.new(e2.outputs[0],mxs.inputs[2]); nt.links.new(mxs.outputs[0],nt.nodes['Material Output'].inputs[0])
    for o in bpy.data.objects:
        if o.type=='MESH' and o.data.materials and o.data.materials[0]!=m_f: o.data.materials[0]=m
    cy.max_bounces=0; cy.transparent_max_bounces=8; bg.inputs[1].default_value=0; go('depth')
