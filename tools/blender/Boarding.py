"""Canopy. Portable boarding stair. Run with cache/blender/python.exe ../../tools/blender/Boarding.py."""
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


# Portable stairs. Local origin is the sill projection on the runway.
HEIGHT=1.67-4.55*sin(.0845)
RISE=HEIGHT/6
DEPTH=.28
tread=mat('Timber with abrasive treads','947951',.09,.71,True)
gunmetal=mat('Cold rolled sheet','64644a',.61,.54,True)
worn=mat('Galvanised ends','929080',.64,.461)
coir=mat('Coir rope','a78255',.01,.91,True)
tape=mat('Visibility tape','d7b555',.1,.68)
def step(n):
 return -.16+(n-6)*DEPTH
for i in range(1,7):
 x=step(i);h=i*RISE
 box((x,h-.044,0),(.276,.082,.888),tread)
 box((x-.13,h-.009,0),(.021,.018,.902),worn)
 for u in (-1,0,1):box((x+.063*u,h-.002,0),(.024,.008,.816),ebony)
 for s in [-1,1]:
  box((x,h-.103,.423*s),(.241,.053,.087),gunmetal)
  circ((x,h-.091,.463*s),(x,h-.091,.472*s),.021,worn,7)
  for j in (1,2):
   circ((x-.115+j*.062,h-.01,.374*s),(x-.115+j*.062,h+.002,.374*s),.009,worn,8)
for s in (-1,1):
 z=.449*s
 circ((-1.763,.025,z),(-.035,HEIGHT-.024,z),.054,gunmetal,12)
 circ((-1.697,.043,z),(-.127,.043,z),.031,worn,10)
 circ((-.135,.063,z),(-.135,HEIGHT-.087,z),.049,gunmetal,10)
 circ((-1.432,.056,z),(-.172,HEIGHT-.277,z),.023,ebony,8)
 for x in (-1.628,-.172):
  box((x,.021,z),(.22,.047,.161),ebony)
  box((x,.054,z),(.14,.024,.119),worn)
 for j in [1,3.5,6]:
  x=step(j);y=j*RISE
  circ((x,y-.138,z),(x,y+.853,z),.023,gunmetal)
  for dy in (-.026,.637,.791):
   circ((x,y+dy,z),(x,y+dy+.05,z),.026,worn)
  circ((x,y+.684,z),(x,y+.75,z),.0245,tape)
 lace([(step(1)-.071,RISE+.8,z),(step(1),RISE+.857,z),(step(6),HEIGHT+.857,z),(step(6)+.072,HEIGHT+.857,z)],.026,gunmetal,12)
 for j in range(24):
  i=j/5+1
  circ((step(i),RISE*i+.857,z),(step(i+.045),RISE*(i+.045)+.857,z),.0275,coir,8)
flush('BoardingStairs')
# Ankle and wrist contacts are animated in ground coordinates. A staggered
# push off, knee lift and controlled set-down are sampled at sixty hertz.
targets=[flush(n) for n in ('Centre','FootL','FootR','WristL','WristR','Posture','Pitch')]
for t in targets:t.empty_display_size=.034
sc.frame_start=0;sc.frame_end=192;sc.render.fps=60
footprints=[(-1.954,0),(-1.826,0)]+[(step(n),n*RISE) for n in range(1,7)]+[(.239,HEIGHT),(.731,HEIGHT),(.972,HEIGHT)]
def smooth(t):
 t=min(1,max(0,t));return t*t*(3-2*t)
def blend(a,b,t):return (1-t)*a+t*b
def curve(points,t):
 i=max(0,min(int(t),len(points)-2));k=t-i
 return blend(points[i],points[i+1],.37*smooth(k)+.63*k)
def animate(o,p,f):
 o.location=xyz(p);o.keyframe_insert('location',frame=f)
for f in range(193):
 t=f*9/192
 phase=min(8,int(t));q=t-phase;lift=sin(q*pi)
 x=curve([-1.89,-1.694,-1.405,-1.125,-.845,-.565,-.285,.049,.505,.89],t)
 y=curve([0,.093,.306,.520,.734,.948,1.162,HEIGHT,HEIGHT,HEIGHT],t)
 lean=smooth(t/.84)*(1-smooth((t-6.3)/2.12))
 support=cos((phase+.35+q)*pi)*.041
 animate(targets[0],(x,y,support*lean),f)
 pitch=[]
 for side in [0,1]:
  active=(phase+1)%2==side
  if active:
   a,b=footprints[phase],footprints[phase+2]
   advance=smooth((q-.119)/.781)
   u=blend(a[0],b[0],advance)
   v=blend(a[1],b[1],smooth(q/.635))+.128*lift**1.25
   # Dorsiflex before the toe clears the leading edge.
   rot=lift*(.237-.34*smooth((q-.28)/.53))
  else:u,v=footprints[phase+1];rot=0
  pitch.append(rot)
  animate(targets[1+side],(u,v+.112,(-1 if side==0 else 1)*(.103+.017*lift)),f)
 hold=smooth(t/.99)*(1-smooth((t-5.97)/1.31))
 h=min(6,max(1,6+(x+.239+.16)/DEPTH))
 left=(x+.012-.145*cos(t*pi),y+.985-.082*lean+.045*lift,-.284)
 right=(blend(x+.07+.109*cos(t*pi),step(h),hold),blend(y+.987,RISE*h+.91,hold),blend(.273,.425,hold))
 animate(targets[3],left,f);animate(targets[4],right,f)
 animate(targets[5],(.958-.125*lean+.027*lift,-.192*lean-.039*lift,.064*sin(t*pi)),f)
 animate(targets[6],(*pitch,hold),f)
for o in targets:o.animation_data.action.name=o.name+'Boarding'
for n in range(1,10):sc.timeline_markers.new('Right plant' if n%2 else 'Left plant',frame=round(n*192/9))
sc.frame_set(0)
bpy.ops.wm.save_as_mainfile(filepath=str(root/'source_assets/Boarding.blend'))
bpy.ops.export_scene.gltf(filepath=str(root/'Canopy/Source/assets/stairway.glb'),export_format='GLB',export_yup=True,export_animations=True,export_frame_range=True,export_force_sampling=True)

# Preserve multiplied paint tint on exporters that only traverse the texture link.
import json, struct
path=root/'Canopy/Source/assets/stairway.glb'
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

