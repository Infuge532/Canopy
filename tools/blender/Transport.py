"""Canopy's original transport. Run with cache/blender/python.exe ../../tools/blender/Transport.py."""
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
# Original tileable paint, stamped lap joints and canvas. Packed into the scene.
N=512
yy,xx=np.mgrid[0:N,0:N]
rng=np.random.default_rng(1943)
def octave(size):
 z=rng.normal(size=(size,size))
 x=xx*size/N;y=yy*size/N
 i=x.astype(int);j=y.astype(int)
 a=x-i;b=y-j
 return sum(z[(i+u)%size,(j+v)%size]*(a if u else 1-a)*(b if v else 1-b) for u in range(2) for v in range(2))
def image(name,layers,nc=True):
 im=bpy.data.images.new(name,N,N,alpha=False)
 if nc:im.colorspace_settings.name='Non-Color'
 values=np.stack((*layers,np.ones((N,N))),axis=-1)
 im.pixels.foreach_set(np.clip(values,0,1).astype('float32').ravel());im.update();im.pack()
 return im
patina=.088*octave(8)+.048*octave(34)+.027*octave(128)+.041*octave(N)
u=np.abs(xx%256-128);v=np.abs(yy%128-64)
seam=np.minimum(u,v)
rivets=np.minimum((u-6)**2+(yy%16-8)**2,(v-6)**2+(xx%16-8)**2)
chips=(octave(168)+.7*octave(35)>.61)*(seam<4.2)
height=.32*np.exp(-rivets/3)-.37*np.exp(-seam**2/2)+.54*patina-.06*chips
value=.77+patina+.43*chips+.67*height-.28*np.exp(-seam**2/10)-.23*np.exp(-rivets/6)
for j in range(355):
 x0,y0=rng.integers(0,N,2)
 for i in range(rng.integers(2,16)):
  value[(y0+i//6)%N,(x0+i)%N]=rng.uniform(.3,1.5)
dx=(np.roll(height,1,1)-np.roll(height,-1,1))*.6
dy=(np.roll(height,1,0)-np.roll(height,-1,0))*.6
paint=image('Riveted skin • weathering',(value,)*3,False)
normal=image('Riveted skin • normal',(.5+dx,.5+dy,1-dx**2-dy**2))
orm=image('Riveted skin • occlusion roughness metal',(.98-.23*np.exp(-seam**2/3),.66-.29*chips-patina,.17+.54*chips+patina))
weave=image('Webbing • warp and weft',(.83+.11*np.cos(xx*pi*.5)*np.sin(yy*pi*.5)+patina,)*3,False)
group=bpy.data.node_groups.new("glTF Material Output",'ShaderNodeTree')
group.interface.new_socket(name='Occlusion',in_out='INPUT',socket_type='NodeSocketFloat')
materials=[]
def mat(name,color,metal=.14,rough=.65,emit=0):
 m=bpy.data.materials.new(name);m.use_nodes=True
 col=tuple((int(color[i:i+2],16)/255)**2.2 for i in (0,2,4))+(1,)
 m.diffuse_color=col
 s=m.node_tree.nodes.get('Principled BSDF').inputs
 s['Base Color'].default_value=col;s['Roughness'].default_value=rough;s['Metallic'].default_value=metal
 if emit:s['Emission Color'].default_value=col;s['Emission Strength'].default_value=emit
 if name in ('Drab enamel','Chalked paint','Zinc chromate','Field canvas','Worn deck','Olive webbing','Jump canvas','Lower aluminium','Interior primer'):
  nodes=m.node_tree.nodes;link=m.node_tree.links.new
  def tex(im,y):
   n=nodes.new('ShaderNodeTexImage');n.image=im;n.location=(-1150,y);return n.outputs[0]
  mix=nodes.new('ShaderNodeMixRGB');mix.location=(-645,360);mix.blend_type='MULTIPLY';mix.inputs[0].default_value=1.
  mix.inputs[2].default_value=col
  fabric=name in ('Field canvas','Worn deck','Olive webbing','Jump canvas')
  link(tex(weave if fabric else paint,360),mix.inputs[1]);link(mix.outputs[0],s['Base Color'])
  if not fabric:
   bump=nodes.new('ShaderNodeNormalMap');bump.location=(-640,-650)
   link(tex(normal,-650),bump.inputs[1]);link(bump.outputs[0],s['Normal'])
   packed=nodes.new('ShaderNodeSeparateColor');packed.location=(-640,-100);link(tex(orm,-100),packed.inputs[0])
   occ=nodes.new('ShaderNodeGroup');occ.node_tree=group;occ.location=(-430,140)
   link(packed.outputs[0],occ.inputs[0]);link(packed.outputs[1],s['Roughness']);link(packed.outputs[2],s['Metallic'])
 materials.append(m)
 return len(materials)-1
od=mat('Drab enamel','616346');fade=mat('Chalked paint','737556');dark=mat('Recess','34382f')
inside=mat('Zinc chromate','878e6a');metal=mat('Oxidised alloy','97968a',.62,.4)
rubber=mat('Rubber','2d2d2a');seat=mat('Field canvas','827252',0,.91)
blue=mat('Blue roundel','1a293d');white=mat('Ivory paint','eee5cc')
yellow=mat('Tip paint','d8b855');lamp=mat('Cabin lamp','ffca79',0,.4,2)
glass=mat('Windshield','304a54',.35,.15);floor=mat('Worn deck','575443')
red=mat('Port light','de4122',0,.4,1);green=mat('Starboard light','35ac74',0,.4,1)
zinc=mat('Interior primer','727553',.15,.88)
ebony=mat('Vulcanite','16191a',.05,.72)
steel=mat('Burnished steel','697071',.72,.35)
oxide=mat('Hot exhaust','694b39',.46,.72)
canvas=mat('Jump canvas','874938',.01,.92)
strap=mat('Olive webbing','55533c',.01,.94)
brass=mat('Bronze latches','95764b',.64,.37)
linen=mat('Web selvage','ac9973',.02,.83)
paintcode=mat('Identification yellow','dbb145',.08,.6)
smoke=mat('Optical glazing','648591',.16,.178)
alum=mat('Lower aluminium','777c72',.45,.57)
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
   scale=1.8 if indices[f.index]==seat else .57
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
def spin(o,axis,turns=1):
 for f in range(1,122,10):
  t=(f-1)/120
  o.rotation_euler[axis]=turns*2*pi*t if turns else 1.52*(.5-.5*cos(pi*t))
  o.keyframe_insert('rotation_euler',index=axis,frame=f)
 o.animation_data.action.name=o.name+'Motion'
 for layer in o.animation_data.action.layers:
  for strip in layer.strips:
   for bag in strip.channelbags:
    for fc in bag.fcurves:
     for k in fc.keyframe_points:k.interpolation='LINEAR'
def arc(a,b,y,r):return [(a*cos(i*pi/18),y+b*sin(i*pi/18)) for i in r]
outline=arc(1.37,.6,1.98,range(19))+[(-1.37,1.58),(-1.37,1.02)]+arc(1.37,.52,0,range(18,37))+[(1.37,1.02),(1.37,1.58)]
def station(z,w=1,h=1,y=.92):return [(x*w,(b-.92)*h+y,z) for x,b in outline]
def run(points,r,m,n=6):
 for a,b in zip(points,points[1:]):circ(a,b,r,m,n)
def stitch(points,r,m):run(points,r,m,4)
def oval(y,w,d,x,z,n=16):
 return [(x+w*sin(pi*i*2/n),y,z+d*cos(pi*i*2/n)) for i in range(n)]
def pouch(x,y,z,w,h,d,m):
 def row(u,k):
  return [(x+w*a*k,y+u*h,z+d*b*k) for a,b in [(.4,.5),(.5,.4),(.5,-.4),(.4,-.5),(-.4,-.5),(-.5,-.4),(-.5,.4),(-.4,.5)]]
 loft([row(a,k) for a,k in [(-.5,.83),(-.39,.99),(.3,1),(.5,.862)]],m)
def pane(points):
 face(points,smoke)
 run(points+[points[0]],.032,od,8)
 center=sum((V(p) for p in points),V((0,0,0)))/len(points)
 inner=[V(p).lerp(center,.072) for p in points]
 run(inner+[inner[0]],.011,rubber)
# The roof and belly are smooth, continuous rolled sheet. Interior ribs stay
# inside the outer skin, with a separate lightly corrugated liner.
# Open strips omit the seam along the centreline (a closed loft would
# otherwise leave an invisible horizontal barrier through the cabin).
def strip(rows,m):
 count=len(rows[0]);offset=len(verts)
 for row in rows:verts.extend(row)
 for i in range(len(rows)-1):
  for j in range(count-1):
   a=offset+i*count+j
   faces.append((a,a+1,a+count+1,a+count));indices.append(m);smooth.append(True)
strip([station(z)[:19] for z in [-5.72,5.37]],od)
strip([station(z)[21:40] for z in [-5.72,5.37]],alum)
# The forebody is closed only below the windshield. Indexed rings transition
# from the centre barrel to a rounded, slightly flattened Douglas-style snout.
def fore(z,w,b,t):
 # As the crown approaches the windshield sill, the rounded nose flattens.
 ridge=max(0.,min(.41,(-7.92-z)*.75))
 h=t-ridge*(t-b)
 below=[(w*cos(i*pi/24),b+(h-b)*(1-max(0,sin(i*pi/24))**(.48+ridge)),z) for i in range(24,-1,-1)]
 above=[(w*cos(i*pi/24),h+(t-h)*sin(i*pi/24),z) for i in range(1,24)]
 return below+above
nose=[(-9.06,.09,.427,.602),(-9.02,.27,.328,.714),(-8.905,.485,.178,.849),(-8.74,.654,.012,.972),(-8.5,.828,-.141,1.081),(-8.212,.981,-.246,1.18),(-7.92,1.097,-.304,1.295)]
loft([fore(*a) for a in nose],[dark,od,od,od,od,od])
# Each station has edges exactly coincident with the glass sill.
base=[(-7.92,1.097,-.304,1.295),(-7.57,1.184,-.346,1.297),(-7.16,1.242,-.4,1.301),(-6.46,1.321,-.45,1.318),(-5.72,1.37,-.52,1.333)]
def belly(z,w,b,t):
 return [(w*cos(i*pi/24),b+(t-b)*(1-sin(i*pi/24)**.48),z) for i in range(24,-1,-1)]
strip([belly(*row) for row in base],od)
def cap(z,w,b,t):return [(w*cos(i*pi/24),b+(t-b)*sin(i*pi/24)**.82,z) for i in range(25)]
# Hinged covers and two recessed service latches on each cheek.
roof=[(-7.94,.03,1.29,1.301),(-7.56,.802,1.883,1.984),(-7.15,1.063,1.976,2.152),(-6.46,1.218,2.025,2.399),(-5.72,1.37,1.98,2.58)]
strip([cap(*row) for row in roof[1:]],od)
# Front, quarter and side panes. Slim A-pillars, visor, wiper arms, sealant.
for s in (-1,1):
 A=(0,1.295,-7.947);B=(s*.821,1.295,-7.93);C=(s*.782,1.889,-7.56);D=(0,1.984,-7.56)
 E=(s*1.184,1.297,-7.57);F=(s*1.063,1.976,-7.15)
 H=(s*1.242,1.301,-7.16);G=(s*1.321,1.318,-6.46);J=(s*1.218,2.025,-6.46)
 pane([A,B,C,D]);pane([B,E,F,C]);pane([E,H,G,J,F])
 face([G,(s*1.37,1.333,-5.72),(s*1.37,1.98,-5.72),J],od)
 face([B,(s*1.097,1.295,-7.92),E],od)
 face([(0,1.295,-7.92),A,B,(s*1.097,1.295,-7.92)],od)
 run([(s*.203,1.284,-7.98),(s*.631,1.488,-7.84),(s*.71,1.73,-7.71)],.013,ebony)
 run([(s*.51,1.37,-7.954),(s*.711,1.711,-7.75)],.017,dark)
 for z,w,b,t in (nose[3],nose[-2]):
  p=fore(z,w+.008,b-.006,t+.006)
  stitch(p+[p[0]],.009,dark)
 # Fill the cheek transition behind the side windows.
 q=station(-5.72)
 face([(s*1.37,1.333,-5.72),(s*1.37,0,-5.72),(s*.67,-.39,-5.72),(s*.90,-.24,-5.72)],od)
# Fore deck includes a low, recessed brow and side panels.
box((0,.177,-6.762),(2.13,.085,2.286),floor)
pouch(0,.838,-7.731,1.937,.762,.277,ebony)
box((0,1.229,-7.725),(1.981,.051,.37),dark)
for s in (-1,1):
 for i in range(5):
  for j in range(2):
   x=s*(.102+i*.179);y=.895+j*.189
   circ((x,y,-7.61),(x,y,-7.563),.078,steel,14)
   circ((x,y,-7.563),(x,y,-7.556),.066,rubber,14)
   run([(x,y,-7.548),(x+.046*sin(9*i+4*j),y+.043*cos(9*i+4*j),-7.547)],.004,white,4)
   for k in range(4):box((x+.053*cos(k*pi/2),y+.053*sin(k*pi/2),-7.547),(.007,.008,.005),linen)
 x=s*.525
 pouch(x,.486,-6.64,.48,.215,.467,dark)
 pouch(x,.628,-6.67,.523,.116,.558,seat)
 pouch(x,.964,-6.4,.511,.782,.159,seat)
 pouch(x,1.336,-6.408,.368,.158,.169,strap)
 for t in (-1,1):box((x+t*.126,1.018,-6.497),(.062,.663,.014),linen)
 circ((x,.329,-7.1),(x,1.012,-7.038),.036,steel)
 run([(x+t*.18,.99+.154*abs(t),-7.018) for t in (-1,-.86,0,.86,1)],.022,ebony,8)
pouch(0,.496,-7.079,.253,.61,.845,dark)
for i in range(4):
 x=(i-1.5)*.055
 circ((x,.76,-7.22),(x,.891,-7.151),.011,metal)
 circ((x,.891,-7.151),(x,.922,-7.15),.023,red if i%2 else ebony)
flush('FlightDeck')
loft([station(*v) for v in [(5.37,),(6,.92,.9,.98),(7.6,.63,.62,1.12),(9.6,.27,.24,1.37),(10,.08,.095,1.4)]],[od,od,fade,od])
for s in [-1,1]:
 x=s*1.37
 zs=[-4.95+i*.844 for i in range(10 if s<0 else 11)]
 end=3.73 if s<0 else 5.37
 for y,h in [(.51,1.02),(1.78,.4)]:box((x,y,(end-5.72)/2),(.046,h,end+5.72),od)
 prev=-5.72
 for z in zs+[end+.233]:
  w=z-.233-prev
  if w>.001:box((x,1.3,prev+w/2),(.046,.56,w),od)
  prev=z+.233
  if z>end:break
  # Glazing sits inside the rubber seal. A lightly embossed metal surround.
  face([(x,yy,z+zz) for yy,zz in [(1.021,-.235),(1.579,-.235),(1.579,.235),(1.021,.235)]],smoke)
  for t in (-1,1):
   box((s*1.403,1.3,z+.263*t),(.016,.639,.026),fade)
   box((s*1.403,1.3+.308*t,z),(.016,.023,.53),fade)
   for h in (.99,1.61):
    circ((s*1.411,h,z+.26*t),(s*1.419,h,z+.26*t),.012,metal,5)
  for t in (-1,1):
   box((x,1.3,z+.233*t),(.08,.6,.039),dark)
   box((x,1.3+.28*t,z),(.08,.046,.49),dark)
 for y in [.76,1.73,1.9]:box((s*1.325,y,(end-5.72)/2),(.045,.032,end+5.72),inside)
 for i in range(13):
  z=-5.37+i*.844
  if z<end:
   box((s*1.323,.99,z),(.054,1.98,.046),inside)
   box((s*1.396,.986,z),(.01,1.967,.013),dark)
   for j in range(13):face([(s*1.405,.08+j*.145+dy,z+dz) for dy,dz in ((0,.008),(.018,.008),(.018,.027),(0,.027))],metal)
   for h in (.224,.91,1.705):
    length=min(.82,end-z-.006)
    box((s*1.394,h,z+length/2),(.01,.015,length),dark)
  for a,b in zip(outline[:9],outline[1:10]):
   circ((s*a[0]*.984,a[1]-.029,z),(s*b[0]*.984,b[1]-.029,z),.031,inside,6)
 for x1,y1 in ((.94,2.35),(.78,2.43),(.32,2.52)):
  circ((s*x1,y1,-5.7),(s*x1,y1,5.37),.018,dark)


 for z in (-4,-1.5,1,3.5):
  box((s*.85,2.35,z),(.22,.11,.32),dark)
  box((s*.85,2.29,z),(.16,.05,.24),lamp)

circ((.12,2.19,-5.72),(.12,2.19,5.46),.015,metal)
for z in [-5.64,-2,.48,3.35,5.35]:circ((.12,2.18,z),(.12,2.56,z),.013,metal)
box((0,-.044,-.17),(2.73,.088,11.1),floor)
for i in range(14):box((i*.19-1.235,.001,-.17),(.008,.003,11.1),dark)
flush('Airframe')
# Pressed bulkheads and a sliding door with a real, unobstructed sight line.
face([(x,y,5.425) for x,y in outline],zinc)
face([(x,y,-5.66) for x,y in outline[:19]],zinc)
face(station(-5.72)[21:40],alum)
for s in (-1,1):
 box((s*.938,1,-5.664),(.861,2,.058),zinc)
 box((s*.505,1,-5.613),(.042,2,.091),metal)
 for z in [-5.604,5.36]:
  for x in (.974,1.193):box((s*x,1,z),(.038,1.98,.053),dark)
  box((s*.994,1.752,z),(.636,.062,.064),dark)
box((0,2.039,-5.607),(2.27,.077,.077),steel)
for z in (-5.571,5.334):
 box((0,2.05,z),(.555,.141,.034),ebony)
 for j in range(8):box(((j-3.5)*.058,2.049,z+(.018 if z<0 else -.018)),(.026,.069,.011),linen)
box((.896,1,-5.545),(.913,1.956,.064),od)
box((.896,1.511,-5.491),(.677,.42,.053),rubber)
box((.896,1.514,-5.461),(.586,.346,.009),glass)
circ((.547,.883,-5.479),(.547,1.082,-5.479),.019,metal)
# Cabin intercom, controls, first aid and canvas stowage.
pouch(-.84,1.386,-5.527,.399,.449,.161,dark)
box((-.84,1.386,-5.423),(.373,.419,.048),rubber)
for i in range(3):
 for j in range(4):
  x=-.959+i*.116;y=1.252+.077*j
  circ((x,y,-5.406),(x,y,-5.379),.022,metal if j else red,8)
  circ((x,y,-5.377),(x,y,-5.349),.012,dark,6)
run([(-.793,1.613,-5.441),(-.837,1.83,-5.541),(-.927,1.826,-5.523),(-1.056,2.26,-5.517)],.012,rubber)
pouch(-.848,.89,-5.504,.379,.263,.204,strap)
box((-.847,.897,-5.391),(.147,.143,.024),white)
for w,h in ((.121,.037),(.037,.121)):box((-.847,.897,-5.375),(w,h,.014),red)
for s in (-1,1):
 for z in [-4,-1.5,1,3.5]:
  for j in [-1,0,1]:box((s*.85,2.264,z+j*.099),(.206,.008,.016),dark)
  run([(s*.958,2.337,z),(s*1.119,2.277,z+.061),(s*1.279,2.079,z+.105)],.013,ebony)
 for x in (.485,.944):
  box((s*x,.007,-.175),(.048,.011,11.03),steel)
  for i in range(35):box((s*x,.015,i*.303-5.372),(.026,.009,.054),rubber)
 # A storage shelf behind the forward bulkhead.
 for z in (-5.293,-2.732,-.215,2.294):
  if s<0 and z>2.5:continue
  box((s*1.244,1.824,z),(.176,.212,.157),dark)
  box((s*1.149,1.819,z),(.013,.172,.132),metal)
  circ((s*1.129,1.836,z),(s*1.148,1.836,z),.028,red,10)
  run([(s*1.214,1.928,z),(s*1.229,2.001,z-.151),(s*.955,2.322,z-.201)],.014,rubber)
for x in [.671,1.126]:
 pouch(x,.426,5.212,.438,.767,.325,strap)
 pouch(x,.65,5.04,.401,.257,.078,seat)
 for t in (-1,1):
  box((x+t*.126,.447,5.004),(.049,.737,.022),dark)
  box((x+t*.126,.478,4.988),(.059,.077,.021),brass)
for y in [.916,1.686]:
 box((0,y,5.322),(2.48,.055,.053),metal)
for j in range(6):run([(-1.15+j*.427,.916,5.294),(-.925+j*.427,1.324,5.272),(-1.15+j*.427,1.686,5.294)],.021,strap)
flush('CabinSystems')
box((-1.364,.99,4.55),(.084,1.98,1.64),od)
for y in (.05,.85,1.93):box((-1.305,y,4.55),(.052,.074,1.61),inside)
for z in (3.8,4.55,5.29):box((-1.307,.99,z),(.05,1.93,.052),inside)
box((-1.25,.96,3.92),(.09,.045,.18),yellow)
for z in (3.808,5.254):
 for i in range(7):
  circ((-1.426,.14+i*.278,z),(-1.404,.14+i*.278,z),.014,metal,6)
for y in (.226,1.644):
 circ((-1.433,y,5.367),(-1.433,y+.148,5.367),.034,steel)
 box((-1.416,y+.067,5.279),(.038,.071,.142),metal)
box((-1.423,.966,3.912),(.034,.19,.128),metal)
circ((-1.451,.932,3.871),(-1.451,.932,4.086),.025,ebony)
for y in (.133,1.836):
 for j in range(6):
  box((-1.411,y,4.029+.19*j),(.014,.053,.136),inside)
spin(flush('CargoDoor',(-1.33,0,5.37)),2,0)
for s in (-1,1):
 for i in range(10 if s<0 else 11):
  z=-4.95+i*.844;x=s*.965
  for t in (-1,1):
   circ((s*1.28,.17,z+t*.364),(s*.73,.42,z+t*.364),.024,metal)
   circ((s*.74,.426,z+t*.364),(s*1.284,.426,z+t*.364),.021,metal)
   box((s*1.276,.759,z+t*.253),(.033,.446,.047),dark)
  # Sag between frame bars, canvas edge tapes and latch plates.
  upholstery=canvas if (i+(1 if s<0 else 0))%5 else seat
  pouch(x,.421,z,.532,.088,.797,upholstery)
  pouch(s*1.258,.761,z,.057,.213,.789,upholstery)
  for j in (-1,1):
   box((s*1.224,.837,z+j*.233),(.023,.36,.054),strap)
   box((s*1.211,.89,z+j*.233),(.017,.053,.069),brass)
   box((s*1.207,.89,z+j*.233),(.017,.029,.041),dark)
   box((x,.46,z+j*.336),(.483,.012,.043),linen)
   circ((s*.644,.426,z+j*.332),(s*.717,.426,z+j*.332),.033,steel,8)
  box((s*1.224,.754,z),(.012,.023,.774),linen)
  if i%3==0:
   pouch(x,.221,z,.374,.224,.557,strap)
   for t in (-1,1):box((s*.784,.216,z+t*.19),(.023,.198,.041),seat)
  circ((s*.683,.427,z-.415),(s*.683,.427,z+.415),.024,metal)
  for a in range(8):
   def ring(j):return (s*.52+.043*cos(j*pi/4),.021,z+.043*sin(j*pi/4))
   circ(ring(a),ring(a+1),.008,metal,5)
  marker=bpy.data.objects.new('Seat'+('L' if s<0 else 'R')+('%02d'%(i+1)),None)
  sc.collection.objects.link(marker);marker.location=xyz((x,.465,z));marker.empty_display_size=.08
flush('FoldingWebSeats')

def section(x,y,z,chord,t,vertical=False):
 a=[]
 for i in range(36):
  p=2*pi*i/36;f=(1-cos(p))*.5
  d=t*sin(p)*(1.35-.8*f)*.5
  a.append((x+d,y,z+f*chord) if vertical else (x,y+d,z+f*chord))
 return a
def roundel(x,y,z,r,axis):
 def pt(dx,dz,l):return (x+dx,y+l,z+dz) if axis==1 else (x-l,y-dz,z+dx)
 if axis==1:
  box((x,y,z),(3.65*r,.009,.91*r),blue);box((x,y+.006,z),(3.39*r,.008,.665*r),white)
 else:
  box((x,y,z),(.012,.91*r,3.65*r),blue);box((x-.007,y,z),(.012,.665*r,3.39*r),white)
 circ(pt(0,0,-.01),pt(0,0,.014),r,blue,48)
 for i in range(10):
  def p(j):return pt((.375 if j%2 else .929)*r*sin(j*pi/5),-(.375 if j%2 else .929)*r*cos(j*pi/5),.019)
  face([pt(0,0,.019),p(i+1),p(i)],white)
loft([section(0,y,z,c,t,True) for y,z,c,t in [(1.59,6,3.86,.65),(2.3,7.05,2.84,.48),(3.48,7.86,2.04,.35),(4.14,8.36,1.51,.206),(4.39,8.72,1.01,.12),(4.433,9.04,.46,.055)]],[od,od,od,fade,fade])
for s in (-1,1):
 I='L' if s<0 else 'R'
 def aero(data,pal):
  rows=[section(s*x,y,z,c,t) for x,y,z,c,t in data]
  if s>0: rows=[row[::-1] for row in rows]
  loft(rows,pal)
 aero([(1.13,-.242,-2.91,4.58,.59),(3.9,-.063,-2.92,4.58,.54),(4.96,.041,-2.8,4.14,.478),(8.39,.375,-2.31,2.96,.341),(10.92,.614,-1.94,2.092,.187),(11.28,.656,-1.76,1.74,.142),(11.46,.677,-1.47,1.06,.085),(11.49,.682,-1.22,.48,.058)],[od,od,od,od,fade,fade,fade])
 aero([(.18,1.37,7.07,2.72,.307),(2.21,1.39,7.48,2.09,.26),(3.65,1.4,7.95,1.35,.154),(3.98,1.4,8.27,.77,.083),(4.03,1.4,8.48,.34,.049)],od)
 circ((s*11.425,.67,-1.12),(s*11.485,.67,-1.12),.078,red if s<0 else green)
 for x,y,z,c in [(5,.04,-2.78,4.14),(6.68,.21,-2.56,3.56),(8.41,.375,-2.31,2.96),(10.89,.617,-1.94,2.092)]:
  w=section(s*x,y,z,c,.118*c if x<10 else .099*c)
  for a,b in zip(w,w[1:]):circ(a,b,.008,dark,4)
 circ((s*5,.182,.42),(s*10.92,.69,-.277),.014,dark)
 circ((s*1.14,1.506,9.13),(s*3.76,1.463,8.966),.01,dark)
 x=s*3.9
 def motor(z,w,h=0):return [(x+w*cos(j*pi/24),.56+h+w*sin(j*pi/24),z) for j in range(48)]
 loft([motor(*v) for v in [(-4.586,.674),(-4.55,.757),(-4.49,.797),(-4.38,.816),(-3.79,.82),(-3.7,.845),(-3.64,.76),(-3.37,.748,-.082),(-2.44,.658,-.302),(-1.36,.49,-.418),(-.3,.176,-.516)]],[dark,metal,fade,od,dark,od,fade,od,od,dark])
 circ((x,.56,-4.597),(x,.56,-4.544),.668,rubber,40)
 for j in range(14):
  def pt(r,z):return (x+r*cos(j*pi/7),.56+r*sin(j*pi/7),z)
  circ(pt(.182,-4.608),pt(.567,-4.608),.079,dark)
  circ(pt(.728,-4.57),pt(.728,-4.592),.016,metal,6)
  circ(pt(.178,-4.687),pt(.546,-4.659),.02,metal,6)
 circ((x,.56,-4.703),(x,.56,-4.58),.266,metal,28)
 for t in (-1,1):
  circ((x+t*.2,-1.35,-2.82),(x+t*.31,.17,-3.13),.078,metal)
  circ((x+t*.237,-1.12,-2.83),(x+t*.46,-.11,-1.84),.045,dark)
  circ((x+t*.206,-1.3,-2.812),(x+t*.244,-.765,-2.936),.09,dark)
  circ((x+t*.66,.38,-3.5),(x+t*.7,.172,-2.54),.097,dark)
 for j in range(6):
  u=x+s*(.69+.037*j)
  face([(u,.247,-2.632),(u+s*.033,.247,-2.632),(u+s*.12,.287,-1.67+.21*j)],dark)

 # Raked cowl flaps and scalloped maintenance panels around the radial.
 for j in range(18):
  a=j*pi/9
  def around(r,z,t,dy=0):return (x+r*cos(t),.56+dy+r*sin(t),z)
  face([around(r,z,t) for r,z,t in [(.809,-3.98,a),(.809,-3.98,a+.324),(.883,-3.619,a+.324),(.883,-3.619,a)]],fade if j%4==2 else od)
  stitch([around(.827,-4.389,a),around(.827,-4.04,a)],.009,dark)
  circ(around(.816,-4.209,a),around(.846,-4.209,a),.019,metal,5)
 for r,z,m in [(.809,-4.42,dark),(.826,-4.369,metal),(.832,-4.018,dark)]:
  loft([motor(z,r),motor(z+.026,r)],m,False)
 # Induction fairing, upper scoop and radial cooling fins.
 def intake(z,zr,y):
  return [(x+.19*zr*cos(j*pi/8),y+.095*zr*sin(j*pi/8),z) for j in range(16)]
 loft([intake(-4.193,1,1.401),intake(-4.103,1.05,1.402),intake(-3.542,.93,1.349),intake(-2.787,.32,1.017)],[metal,od,od])
 loft([intake(-4.204,.87,1.402),intake(-4.199,.87,1.402)],ebony)
 for j in range(14):
  t=j*pi/7
  def ray(r,z):return (x+cos(t)*r,.56+sin(t)*r,z)
  for k in range(4):
   h=.348+k*.064
   circ(ray(h,-4.621),ray(h+.019,-4.621),.085,steel,7)
  circ(ray(.545,-4.674),ray(.601,-4.674),.038,oxide,6)
 # Telescoping undercarriage, brake lines and scissor links.
 for t in (-1,1):
  run([(x+t*.27,-1.246,-2.855),(x+t*.34,-.994,-2.633),(x+t*.31,-.717,-2.961)],.041,metal,7)
  run([(x+t*.188,-1.351,-2.86),(x+t*.261,-.837,-3),(x+t*.294,-.42,-3.136),(x+t*.499,-.27,-2.56)],.012,ebony)
  circ((x+t*.299,-.642,-2.963),(x+t*.312,-.309,-3.021),.12,dark,10)
  for y in (-.81,-.75,-.69):
   circ((x+t*.244,y,-2.936),(x+t*.244,y+.033,-2.94),.103,steel,10)
  run([(x+t*.661,.32,-3.5),(x+t*.721,.242,-3.308),(x+t*.797,.137,-2.563)],.094,oxide,10)
  circ((x+t*.795,.139,-2.584),(x+t*.797,.137,-2.544),.076,ebony)
 circ((x-.367,-.618,-2.961),(x+.367,-.618,-2.961),.065,metal)
 # Leading edge rubber boot, hinged trailing edge, nacelle access panels.
 wing=[(1.36,-.228,-2.91,4.58,.59),(3.9,-.063,-2.92,4.58,.54),(4.96,.041,-2.8,4.14,.478),(8.39,.375,-2.31,2.96,.341),(10.92,.614,-1.94,2.092,.187),(11.28,.656,-1.76,1.74,.142)]
 def upper(r,j):
  xx,y,z,c,t=r;p=section(s*xx,y,z,c,t)[j%36]
  return (p[0],p[1]+(.011 if j>=0 else -.011),p[2]-.008)
 strip([[upper(r,j) for j in range(-3,4)] for r in wing],rubber)
 for j in (4,8,13,16,-14):
  stitch([upper(r,j) for r in wing],.008,dark)
 for r in wing[1:-1]:
  run([upper(r,j) for j in range(5,16)],.007,metal,4)
 for a,b in zip(wing[2:],wing[3:]):
  for t in [.1,.51,.886]:
   v=V(upper(a,14)).lerp(V(upper(b,14)),t)
   box((v[0],v[1],v[2]),(.108,.033,.168),steel)
 # Recessed landing lights with polished retaining ring.
 xx=s*6.771
 circ((xx,.216,-2.623),(xx,.216,-2.526),.146,steel,16)
 circ((xx,.216,-2.645),(xx,.216,-2.617),.116,white,16)
 for j in (-1,1):circ((xx+j*.031,.146,-2.649),(xx+j*.031,.289,-2.649),.009,metal,5)
 for xx,y,z,r in [(5.435,.328,-1.367,.164),(5.934,.358,-1.326,.135),(9.857,.642,-1.017,.093)]:
  circ((s*xx,y,z),(s*xx,y+.018,z),r,dark,14)
  circ((s*xx,y+.018,z),(s*xx,y+.029,z),r*.83,fade,14)
 flush('PortWing' if s<0 else 'StarboardWing')
 for j in range(3):
  a=(j*2*pi/3)+s*.18
  def blade(r,w,k):
   return [(x+r*cos(a)+w*sin(a)*cos(t*pi/7),.56+r*sin(a)-w*cos(a)*cos(t*pi/7),-4.72+k*sin(t*pi/7)+w*.13*cos(t*pi/7)) for t in range(14)]
  loft([blade(*v) for v in [(.1,.059,.06),(.44,.129,.041),(1.18,.134,.037),(1.521,.109,.024),(1.627,.101,.02),(1.702,.068,.017),(1.731,.023,.009)]],[dark,rubber,rubber,rubber,yellow,yellow])
 loft([motor(z,r) for z,r in [(-5.01,.043),(-4.962,.129),(-4.838,.18),(-4.734,.19),(-4.675,.166)]],metal)
 spin(flush('Prop'+I,(x,.56,-4.72)),1,-5)
def wheel(name,x,y,z,r):
 def wr(t,w):return [(x+r*t,y+r*w*sin(j*pi/18),z+r*w*cos(j*pi/18)) for j in range(36)]
 loft([wr(t,w) for t,w in [(-.277,.48),(-.285,.75),(-.239,.899),(-.141,.983),(0,1),(.141,.983),(.239,.899),(.285,.75),(.277,.48)]],rubber)
 circ((x-.3*r,y,z),(x+.3*r,y,z),r*.484,metal,32)
 for t in [-1,1]:
  circ((x+t*.3*r,y,z),(x+t*.337*r,y,z),r*.231,dark,24)
  for j in range(8):
   a=y+r*.353*cos(j*pi/4);b=z+r*.353*sin(j*pi/4)
   circ((x+t*.3*r,a,b),(x+t*.318*r,a,b),r*.053,dark,6)
 for t in [-1,1]:
  for h,w in [(.058,.999),(.124,.992),(.228,.925)]:
   loft([wr(t*h,w),wr(t*(h+.018),w-.005)],ebony,False)
  loft([wr(t*.301,.49),wr(t*.319,.499),wr(t*.322,.463),wr(t*.301,.458)],steel,False)
  for j in range(8):
   theta=(j+.5)*pi/4
   a=y+r*.359*cos(theta);b=z+r*.359*sin(theta)
   circ((x+t*.299*r,a,b),(x+t*.331*r,a,b),r*.026,brass,5)
 spin(flush(name,(x,y,z)),0,-2)
wheel('WheelL',-3.9,-1.35,-2.82,.565);wheel('WheelR',3.9,-1.35,-2.82,.565)
for s in [-1,1]:circ((s*.096,-.76,8.02),(s*.114,.44,7.65),.054,metal)
# Rudder tab, cable fairings, aerial stay and recessed position lights.
for s in (-1,1):
 run([(s*.206,2.047,9.254),(s*.164,3.301,9.393),(s*.094,4.102,9.463)],.017,dark)
 for y,z,x in [(2.15,9.238,.198),(3.017,9.346,.168),(3.882,9.421,.109)]:
  box((s*x,y,z),(.067,.077,.181),steel)
 run([(s*.096,-.66,8.018),(s*.154,-.44,7.821),(s*.084,-.291,7.879)],.024,metal)
circ((0,2.36,-5.678),(0,3.076,-5.472),.027,steel)
circ((0,3.063,-5.476),(0,4.129,8.414),.006,ebony)
circ((0,2.458,-4.93),(0,3.053,-5.477),.019,od)
circ((0,4.426,9.128),(0,4.481,9.128),.043,red)
circ((0,1.404,9.978),(0,1.404,10.04),.057,white)
flush('TailFork')
wheel('TailWheel',0,-.76,8.02,.237)
roundel(-1.402,.495,1.64,.442,0)
# Follow dihedral at the wing roundel using local mesh coordinates.
roundel(-8.16,.56,-1.13,.793,1)
verts[:]=[(x,y-(x+8.16)*.093,z) if x<-5 else (x,y,z) for x,y,z in verts]
# Tail serial follows the thickness of the curved rudder.
segments=[(0,1,1,1),(1,1,1,.5),(1,.5,1,0),(0,0,1,0),(0,.5,0,0),(0,1,0,.5),(0,.5,1,.5)]
for s in (-1,1):
 for j,bits in enumerate(['bcfg','abged','abc','abcdef','abged']):
  def rudder(u,v):
   z=8.225+j*.191+u*.126;y=2.979+v*.297
   f=(z-(7.453+(y-2.979)*.68))/(2.459-(y-2.979)*.677)
   return (s*(.013+(.206-(y-2.979)*.058)*2*math.sqrt(max(0,f*(1-f)))*(1.35-.8*f)),y,z)
  for bit in bits:
   a,b,c,d=segments[ord(bit)-97]
   circ(rudder(a,b),rudder(c,d),.013,paintcode,5)
flush('ServiceMarkings')
sc.frame_set(1)
bpy.ops.wm.save_as_mainfile(filepath=str(root/'source_assets/Transport.blend'))
bpy.ops.export_scene.gltf(filepath=str(root/'Canopy/Source/assets/transport.glb'),export_format='GLB',export_yup=True,export_animations=True,export_frame_range=True,export_force_sampling=True)

# Preserve multiplied paint tint on exporters that only traverse the texture link.
import json, struct
path=root/'Canopy/Source/assets/transport.glb'
raw=path.read_bytes()
end=20+struct.unpack_from('<I',raw,12)[0]
g=json.loads(raw[20:end])
for entry in g['materials']:
 pbr=entry['pbrMetallicRoughness']
 if entry['name']=='Optical glazing':
  entry['alphaMode']='BLEND';pbr['baseColorFactor']=[.112,.243,.314,.33]
 if 'baseColorTexture' in pbr:
  pbr['baseColorFactor']=list(bpy.data.materials[entry['name']].diffuse_color)
txt=json.dumps(g,ensure_ascii=False,separators=(',',':')).encode()
txt+=b' '*(-len(txt)%4)
path.write_bytes(raw[:8]+struct.pack('<II',len(raw)-end+20+len(txt),len(txt))+b'JSON'+txt+raw[end:])

