"""Canopy • original smoke volume and 60 Hz editable emission paths.
Run in bpy 5.2. Two half-volume projections preserve parallax and self-shadow.
The stylised billows are procedural density fields, not a Mantaflow bake.
"""
import bpy, math, random, numpy as np, struct, zlib, json
from pathlib import Path
from mathutils import Vector
root=Path(__file__).resolve().parents[2]
out=root/'Canopy'/'Source'/'assets'
evidence=root/'evidence'/'field'
evidence.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.fps=60;sc.frame_start=0;sc.frame_end=166
sc.name='Plume • density and illumination'
rng=random.Random(3428)
N=192;D=40
frames=list(range(13))+list(range(14,42,2))+list(range(44,84,4))+list(range(85,166,8))
assert len(frames)==48
def png(name,a):
    h,w,c=a.shape
    def part(k,data):
        return struct.pack('>I',len(data))+k+data+struct.pack('>I',zlib.crc32(k+data))
    data=b''.join(b'\0'+r.tobytes() for r in a)
    name.write_bytes(b'\x89PNG\r\n\x1a\n'+part(b'IHDR',struct.pack('>2I5B',w,h,8,6,0,0,0))+part(b'IDAT',zlib.compress(data,6))+part(b'IEND',b''))
def clamp(x):return max(0.,min(1.,x))
def smooth(t):
    t=clamp(t);return t*t*(3-2*t)
blobs=[]
for j in range(13):
    o=bpy.data.objects.new('Thermal %02d'%j,None);sc.collection.objects.link(o)
    o.empty_display_type='SPHERE';o.empty_display_size=1.
    a=j*2.3999
    r=rng.uniform(.52,1.02) if j else .06
    lift=rng.uniform(.2,1.12) if j else .55
    strength=rng.uniform(.52,.97) if j else 1.23
    speed=rng.uniform(.71,1.14)
    offset=j%5
    for f in range(167):
        t=max(0,(f-offset)/60)
        opening=(1-math.exp(-t*12*speed))
        v=opening*(.94+.21*t)*r
        x=v*math.cos(a)+.26*t+.103*math.sin(3*t+j)
        y=v*math.sin(a)+.17*math.sin(t*(2.5-speed)+j)
        h=.13+opening*lift+.77*t*speed+.35*math.sin(t*1.8)*lift
        s=(.07+.79*opening+.21*t)*strength
        o.location=(x,y,h);o.scale=(s,s*.93,s*1.16)
        o['Density']=float((.0 if f<offset else 1.)*(1-.41*smooth(t/1.3))*(1-smooth((t-1.47)/1.17)))
        for path in ['location','scale','["Density"]']:o.keyframe_insert(data_path=path,frame=f)
    blobs.append(o)
# Sample one spatial field at several frequencies. Offsetting coordinates
# upward in time carries fine detail into the rising plume.
Z,Y,X=np.meshgrid(np.linspace(-1.95,1.95,D,dtype='f'),np.linspace(4.55,-.95,N,dtype='f'),np.linspace(-2.75,2.75,N,dtype='f'),indexing='ij')
def turbulent():
    n=np.random.default_rng(512)
    vol=np.zeros_like(X)
    for size,amp in ((6,.24),(12,.17),(23,.10),(39,.058),(73,.035)):
        block=n.standard_normal((size,size,size),dtype='f')
        for axis,target in enumerate(vol.shape):
            u=np.linspace(0,size-1.00001,target,dtype='f')
            ix=np.floor(u).astype(int);w=u-ix;w=(w*w*(3-2*w)).astype('f')
            p=np.moveaxis(block,axis,-1)
            block=np.moveaxis(p[...,ix]*(1-w)+p[...,ix+1]*w,-1,axis)
        vol+=amp*block
    return vol
field=turbulent()
def slide(f,r,axis):
    j=math.floor(r);weight=r-j
    return np.roll(f,j,axis)*(1-weight)+np.roll(f,j+1,axis)*weight
atlas=[np.zeros((N*6,N*8,4),'uint8') for _ in range(2)]
fade=np.clip((2.735-np.abs(X))*3.9,0,1)*np.clip((4.54-Y)*3,0,1)*np.clip((Y+.25)*6,0,1)
for k,f in enumerate(frames):
    sc.frame_set(f);t=f/60
    n=slide(slide(field,-t*18,1),t*5,2)
    swirl=slide(field[::-1],-t*25,1)
    density=np.full_like(n,-1)
    for j,o in enumerate(blobs):
        if not o['Density']:continue
        x,z,y=o.location;s=o.scale.x
        # Bound the work to each animated density support.
        a=np.s_[max(0,int((z-1.45*s+1.95)*D/3.9)-1):min(D,int((z+1.45*s+1.95)*D/3.9)+2),
                max(0,int((4.55-y-1.78*s)*N/5.5)-1):min(N,int((4.55-y+1.78*s)*N/5.5)+2),
                max(0,int((x-1.5*s+2.75)*N/5.5)-1):min(N,int((x+1.5*s+2.75)*N/5.5)+2)]
        d=((X[a]-x)**2+1.12*(Z[a]-z)**2+.75*(Y[a]-y)**2)/(s*s)
        density[a]=np.maximum(density[a],(1-d)*o['Density'])
    shape=np.clip(density+.79*n+.42*swirl,0,1)*np.clip((density+.76)*2.5,0,1)*fade
    shape*=1-smooth((t-1.35)/1.33)
    opacity=1-np.exp(-shape*.45)
    heat=np.clip((.75-1.50*t+.75*swirl+.69*n+.54*density-.22*(np.abs(X)+np.abs(Z)+np.abs(Y-.55)))*1.46,0,1)*(1-smooth((t-.21)/.31))
    sun=.46+.51*np.exp(-np.cumsum(shape,axis=1)*.23)
    color=np.empty((*X.shape,3),dtype='f')
    for c,(base,hue,gain) in enumerate(((.48,1.17,1),(.46,.93,3.21),(.44,.68,7.4))):
        color[...,c]=np.clip((base*sun*(1-.42*density)+n*.05)*(1-heat)+hue*heat**gain,0,1)
    for i in range(2):
        band=slice(i*D//2,(i+1)*D//2)
        a=opacity[band]
        trans=np.cumprod(1-a,axis=0)
        transmit=a*np.concatenate((np.ones_like(a[:1]),trans[:-1]))
        alpha=1-trans[-1]
        rgb=(color[band]*transmit[...,None]).sum(0)/np.maximum(.0001,alpha[...,None])
        rgba=np.dstack((rgb,alpha))
        atlas[i][k//8*N:k//8*N+N,k%8*N:k%8*N+N]=(np.clip(rgba,0,1)*255).astype('uint8')
    if k%8==0:print('Volume',k,flush=True)
assets=[]
for i,image in enumerate(atlas):
    name=out/('plume-%d.png'%i);png(name,image);assets.append(name)
(out/'plume.json').write_text(json.dumps({'frames':frames,'size':N,'fps':60},separators=(',',':')))
# Cycles proof scene. Two optical-depth passes with animated UV offsets.
for i,name in enumerate(assets):
    bpy.ops.mesh.primitive_plane_add(size=5.5,location=(0,(-.48,.48)[i],1.8),rotation=(math.pi/2,0,0))
    obj=bpy.context.object;obj.name=('Foreground vapour','Rear vapour')[i]
    mat=bpy.data.materials.new(obj.name);mat.use_nodes=True;obj.data.materials.append(mat)
    tree=mat.node_tree;nodes=tree.nodes;links=tree.links
    uv=nodes.new('ShaderNodeTexCoord');uv.location=(-1200,100)
    mapping=nodes.new('ShaderNodeMapping');mapping.location=(-990,100);mapping.inputs['Scale'].default_value=(1/8,1/6,1)
    for k,f in enumerate(frames):
        mapping.inputs['Location'].default_value=(k%8/8,(5-k//8)/6,0)
        mapping.inputs['Location'].keyframe_insert(data_path='default_value',frame=f)
    for c in tree.animation_data.action.layers[0].strips[0].channelbags[0].fcurves:
        for pt in c.keyframe_points:pt.interpolation='CONSTANT'
    tx=nodes.new('ShaderNodeTexImage');tx.location=(-660,100);tx.image=bpy.data.images.load(str(name));tx.image.pack()
    bs=nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(0,0,0,1);bs.inputs['Emission Strength'].default_value=1.
    links.new(uv.outputs['UV'],mapping.inputs[0]);links.new(mapping.outputs[0],tx.inputs[0])
    links.new(tx.outputs['Color'],bs.inputs['Emission Color']);links.new(tx.outputs['Alpha'],bs.inputs['Alpha'])
bpy.ops.object.camera_add(location=(0,-8,1.8),rotation=(math.pi/2,0,0));sc.camera=bpy.context.object
sc.camera.data.type='ORTHO';sc.camera.data.ortho_scale=5.35
sc.world=bpy.data.worlds.new('Smoke stage');sc.world.color=(.047,.063,.059)
sc.render.engine='CYCLES';sc.cycles.samples=3;sc.cycles.use_denoising=False
sc.render.threads_mode='FIXED';sc.render.threads=3
sc.render.resolution_x=sc.render.resolution_y=384;sc.render.resolution_percentage=100
sc.view_settings.view_transform='Standard'
bpy.context.preferences.filepaths.save_version=0
bpy.context.preferences.filepaths.file_preview_type="NONE"
sc.frame_set(10);bpy.ops.wm.save_as_mainfile(filepath=str(root/'source_assets'/'Plume.blend'))
for f in [9,22,52]:
    sc.frame_set(f);sc.render.filepath=str(evidence/('blender-plume-%s.png'%f));bpy.ops.render.render(write_still=True)
