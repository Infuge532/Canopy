"""Canopy. The bamboo gate. Run with cache/blender/python.exe ../../tools/blender/Saw.py."""
import bpy, math, numpy as np
from math import sin,cos,pi
from pathlib import Path
from mathutils import Vector as V
root=Path(__file__).resolve().parents[2]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.file_preview_type='NONE'
bpy.context.preferences.filepaths.save_version=0
sc=bpy.context.scene
sc.render.fps=60
sc.frame_end=121

N=512
y,x=np.mgrid[0:N,0:N];r=np.random.default_rng(1944)
weave=.74+.084*np.cos(x*.38+y*.08+np.sin(y*.092+x*.11)*2.4)+.083*np.cos(x*.18+y*.021)+.058*r.normal(size=x.shape)
texture=bpy.data.images.new('Distressed ash grain',N,N,alpha=False)
texture.pixels.foreach_set(np.stack((weave,weave,weave*.98,np.ones_like(weave)),axis=-1).astype('float32').ravel())
texture.update();texture.pack()
materials=[]
def mat(name,color,metal=.02,rough=.84,fabric=False):
 m=bpy.data.materials.new(name);m.use_nodes=True
 col=tuple((int(color[i:i+2],16)/255)**2.2 for i in (0,2,4))+(1,)
 m.diffuse_color=col
 s=m.node_tree.nodes.get('Principled BSDF').inputs
 s['Base Color'].default_value=col;s['Roughness'].default_value=rough;s['Metallic'].default_value=metal
 if fabric:
  nodes=m.node_tree.nodes;link=m.node_tree.links.new
  n=nodes.new('ShaderNodeTexImage');n.image=texture;n.location=(-1100,320)
  mix=nodes.new('ShaderNodeMixRGB');mix.location=(-645,360);mix.blend_type='MULTIPLY';mix.inputs[0].default_value=1.
  mix.inputs[2].default_value=col
  link(n.outputs[0],mix.inputs[1]);link(mix.outputs[0],s['Base Color'])
 materials.append(m)
 return len(materials)-1
hbt=mat('HBT','818058',fabric=True);web=mat('Webbing','9c885c',fabric=True)
shell=mat('Parkerized enamel','585c3e',.35,.72)
leather=mat('Horsehide','603f2d',.06,.58)
trim=mat('Stitch','c8b887',fabric=True)
ebony=mat('Bakelite','322b21',.16,.5); brass=mat('Brass','ad8c4f',.58,.4)
lens=mat('Smoked glass','36474a',.62,.23)
cloth=mat('Indigo','394557',fabric=True)
verts=[];faces=[];indices=[];smooth=[]
def xyz(a):return (a[0],-a[2],a[1])
def flush(name,p=(0,0,0)):
 me=None
 if verts:
  me=bpy.data.meshes.new(name)
  me.from_pydata([xyz(V(a)-V(p)) for a in verts],[],faces)
  subset=sorted(set(indices))
  for x in subset:me.materials.append(materials[x])
  for f,i,h in zip(me.polygons,indices,smooth):f.material_index=subset.index(i);f.use_smooth=h
  me.update()
  # Seam-aware local box projection in metres, including interior hardware.
  uv=me.uv_layers.new(name="Shop grain")
  for f in me.polygons:
   axis=max(range(3),key=lambda i:abs(f.normal[i]))
   b,c=((1,2),(0,2),(0,1))[axis]
   scale=2.8
   for loop in f.loop_indices:
    v=me.vertices[me.loops[loop].vertex_index].co
    uv.data[loop].uv=(scale*v[b],scale*v[c])
  verts.clear();faces.clear();indices.clear();smooth.clear()
 o=bpy.data.objects.new(name,me);sc.collection.objects.link(o);o.location=xyz(p)
 return o
def face(points,m,h=False):
 faces.append(tuple(range(len(verts),len(verts)+len(points))));verts.extend(points);indices.append(m);smooth.append(h)
def loft(rows,m,caps=True,h=True):
 n=len(rows[0]);a=len(verts)
 for row in rows:verts.extend(row)
 for j in range(len(rows)-1):
  for i in range(n):
   l=a+j*n+i;r=a+j*n+(i+1)%n
   faces.append((l,r,r+n,l+n));indices.append(m if type(m)==int else m[j]);smooth.append(h)
 if caps:
  face(rows[0][::-1],m if type(m)==int else m[0]);face(rows[-1],m if type(m)==int else m[-1])
def box(p,d,m):
 x,y,z=p;u,v,w=[i*.5 for i in d]
 loft([[(x+u*a,y+v*b,z+t*w) for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)]] for t in (-1,1)],m,True,False)
def circ(a,b,r,m,n=10):
 d=(V(b)-V(a)).normalized()
 u=d.orthogonal().normalized();v=d.cross(u)
 loft([[V(p)+r*(cos(i*2*pi/n)*u+sin(i*2*pi/n)*v) for i in range(n)] for p in (a,b)],m)

def oval(y,w,d,x=0,z=0,n=32,wear=0):
 return [(x+w*sin(a*2*pi/n),y+wear*(sin(a*.98)+.4*cos(a*.62)),z+d*cos(a*2*pi/n)) for a in range(n)]
def bundle(x,y,z,w,h,d,m):
 def profile(a,b):
  return [(x+w*u*b,y+h*a,z+d*v*b) for u,v in [(.38,.5),(.5,.36),(.5,-.36),(.38,-.5),(-.38,-.5),(-.5,-.36),(-.5,.36),(-.38,.5)]]
 loft([profile(a,b) for a,b in [(-.5,.79),(-.415,.986),(0,1),(.39,.99),(.5,.77)]],m)
def lace(points,r,m,n=6):
 for a,b in zip(points,points[1:]):circ(a,b,r,m,n)

# The saw, the left grip point and elbows share a metric origin at the tie.
timber=mat('Oiled ash','ae6736',.01,.54,True)
metal=mat('Nickel steel','868681',.67,.437,True)
edge=mat('Ground steel','cdcbc0',.74,.389)
rust=mat('Patina','635245',.43,.72)
fibre=mat('Bamboo splinter','d1b17a',.02,.79)
def polygon(p,y,m,t=.006):
 a=[(x,y-t*.5,z) for x,z in p]
 b=[(x,y+t*.5,z) for x,z in p]
 loft([a,b],m,True,False)
# Spring blade with integral teeth and curved spine.
polygon([(-.532,.018),(-.545,.01),(-.557,-.03),(-.552,-.041),(-.071,-.041),(-.071,.054),(-.136,.059),(-.291,.047),(-.476,.027)],0,metal,.0032)
for j in range(61):
 x=-.548+j*.0076
 polygon([(x,-.0405),(x+.0057,-.049),(x+.0076,-.0405)],.0003*(-1 if j%2 else 1),edge,.0024)
lace([(-.524,.002,.018),(-.29,.002,.047),(-.13,.002,.059)],.0011,edge,5)
for j in range(13):
 x=-.494+j*.0297
 polygon([(x,.015),(x+.018,.016),(x+.021,.013)],.00169,rust,.00015)
# Bow handle with hand relief, flared heel, tapered cheek and brass fasteners.
grip=[oval(y,w,d,x,z,20) for y,w,d,x,z in [(-.084,.021,.019,-.011,.003),(-.073,.023,.02,-.004,0),(-.057,.018,.017,0,-.002),(-.025,.017,.016,.003,-.002),(.026,.016,.017,.003,-.003),(.053,.018,.016,.001,0),(.071,.022,.021,-.003,.002),(.085,.019,.02,-.012,.004)]]
loft(grip,timber)
for s in [-1,1]:
 for y in (.069,.079):
  circ((-.006,s*y,.003),(-.068,s*y,.003),.014,timber,12)
 loft([oval(s*y,w,d,-.075,.002,18) for y,w,d in [(0,.023,.035),(.028,.021,.032),(.067,.019,.02),(.082,.014,.014)]],timber)
 # Ferrule and the blade's folded socket
 polygon([(-.142,.031),(-.113,.041),(-.073,.033),(-.066,-.022),(-.099,-.034),(-.143,-.027)],.011*s,timber,.019)
 for x,z in [(-.125,.013),(-.101,-.016),(-.088,.016)]:
  circ((x,.02*s,z),(x,.023*s,z),.0074,brass,14)
  circ((x,.023*s,z),(x,.0237*s,z),.0039,rust,12)
 for y in (.058,.064):
  circ((0,s*y,0),(0,s*(y+.003),0),.0193,leather,16)
saw=flush('Saw')
loft([oval(y,w,d,x,z,5) for y,w,d,x,z in [(-.012,.0002,.0003,-.0008,0),(-.005,.0017,.0009,0,0),(.002,.0014,.0012,.0007,.0002),(.014,.00021,.00014,.003,.0011)]],fibre)
chip=flush('Splinter')
chip.location=(.38,0,-1.1)
controls=[flush(n) for n in ('Brace','ElbowL','ElbowR','Pressure','Stroke')]
for o in controls:o.empty_display_size=.023
sc.frame_start=0;sc.frame_end=1020;sc.render.fps=60
def smooth(x):
 x=min(1,max(0,x));return x*x*(3-2*x)
def move(o,p,f):
 o.location=xyz(p);o.keyframe_insert('location',frame=f)
# Hand-drawn timing of reversals, slower on approach and on the last pull.
reversals=[7.12,7.55,7.98,8.34,8.69,9.02,9.35,9.68,10.02,10.39,10.77,11.09,11.42,11.74,12.04,12.34,12.64,12.93,13.24,13.55,13.88,14.19,14.5]
for j in range(1021):
 t=j/60.
 i=max(0,min(len(reversals)-2,sum(t>=v for v in reversals)-1))
 f=max(0,min(1,(t-reversals[i])/(reversals[i+1]-reversals[i])))
 phase=i+f
 pull=cos(phase*pi)
 tension=.77+.19*sin(t*4.14)
 brace=smooth((t-6.01)/.87)*(1-smooth((t-14.39)/.64))
 reach=smooth((t-6.29)/.83)*(1-smooth((t-14.52)/.59))
 strain=smooth((t-7.04)/.39)*(1-smooth((t-14.49)/.13))
 depth=smooth((t-7.12)/7.38)
 press=strain*abs(sin(phase*pi))
 breath=sin(t*2.53)+.27*sin(t*3.4)
 sweep=(.083+.007*sin(t*5.34))*pull
 move(saw,(.299+sweep+.17*(1-reach),.005-.66*(1-reach)+.003*sin(phase*pi)+.0012*breath,.123-.041*depth+.203*(1-reach)+.002*sin(phase*2*pi)),j)
 saw.rotation_euler=(.16+.029*pull+.47*(1-reach),-.027*sin(phase*pi)+.46*(1-reach),.019*sin(phase*pi)-.076*(1-reach))
 saw.keyframe_insert('rotation_euler',frame=j)
 move(controls[0],(-.3-.169*(1-brace)+press*.001,.176-.837*(1-brace)+.0009*breath,.016+.375*(1-brace)+press*.0016),j)
 move(controls[1],(-.544,-.236-.41*(1-brace)+.027*breath,.435+.074*(1-brace)),j)
 move(controls[2],(.416+.071*pull,-.313-.33*(1-reach)+.028*breath,.49+.057*pull),j)
 move(controls[3],(smooth((t-6.74)/.24)*(1-smooth((t-14.36)/.23)),tension,press),j)
 move(controls[4],(phase,depth,reach),j)
for o in [saw]+controls:o.animation_data.action.name=o.name+'Gesture'
for v in reversals:sc.timeline_markers.new('Return' if reversals.index(v)%2 else 'Draw',frame=round(v*60))
sc.frame_set(0)
bpy.ops.wm.save_as_mainfile(filepath=str(root/'source_assets/Saw.blend'))
bpy.ops.export_scene.gltf(filepath=str(root/'Canopy/Source/assets/saw.glb'),export_format='GLB',export_yup=True,export_animations=True,export_frame_range=True,export_force_sampling=True)

# Preserve multiplied paint tint on exporters that only traverse the texture link.
import json, struct
path=root/'Canopy/Source/assets/saw.glb'
raw=path.read_bytes()
end=20+struct.unpack_from('<I',raw,12)[0]
g=json.loads(raw[20:end])
for entry in g['materials']:
 pbr=entry['pbrMetallicRoughness']
 if 'baseColorTexture' in pbr:
  pbr['baseColorFactor']=list(bpy.data.materials[entry['name']].diffuse_color)
txt=json.dumps(g,ensure_ascii=False,separators=(',',':')).encode()
txt+=b' '*(-len(txt)%4)
path.write_bytes(raw[:8]+struct.pack('<II',len(raw)-end+20+len(txt),len(txt))+b'JSON'+txt+raw[end:])

