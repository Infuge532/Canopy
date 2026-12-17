"""Canopy's period wardrobe. Run with cache/blender/python.exe ../../tools/blender/Wardrobe.py."""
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
weave=.777+.116*np.cos((x+np.where(x%32<16,y,-y))*pi/2)+.06*np.sin(y*pi/2)+.035*r.normal(size=x.shape)
texture=bpy.data.images.new('Herringbone twill',N,N,alpha=False)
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
   scale=3.2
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
def wave(o,axis=0,f=.07):
 for i,t in enumerate([0,1,-.4,.65,-.4,0]):
  o.rotation_euler[axis]=t*f;o.keyframe_insert('rotation_euler',index=axis,frame=i*12+1)
 o.animation_data.action.name=o.name+'Cloth'
sc.frame_end=61
# Headpieces are in the head's local space with negative Z facing forward.
for jp in (False,True):
 rings=[(-.003,.123,.134),(.006,.124,.134),(.019,.111,.123),(.075,.103,.116),(.116,.078,.091),(.14,.041,.049),(.146,.01,.011)] if jp else [(.004,.129,.155),(.011,.13,.156),(.018,.12,.138),(.065,.115,.132),(.113,.094,.111),(.14,.06,.074),(.15,.022,.028)]
 def dome(y,w,d):
  return [(x,t+.018*max(0,-z/d)**3*max(0,1-y/.103)-.013*max(0,z/d)*(1-y/.15),z) for x,t,z in oval(y,w,d)]
 loft([dome(y,w,d) for y,w,d in rings], [ebony]+[shell]*(len(rings)-2),False)
 face(dome(*rings[-1]),shell)
 loft([dome(y,w-.004,d-.004) for y,w,d in rings[:4]][::-1],ebony,False)
 for s in [-1,1]:
  lace([(s*.103,.029,.022),(s*.09,-.052,.018),(s*.042,-.113,-.042),(0,-.118,-.049)],.0045,leather)
  bundle(s*.091,-.048,.017,.009,.022,.017,brass)
 if jp:
  pts=[(.013*(1 if j%2==0 else .44)*sin(j*pi/5),.058+.013*(1 if j%2==0 else .44)*cos(j*pi/5),-.12) for j in range(10)]
  for j in range(10):face([(0,.058,-.12),pts[j],pts[(j+1)%10]],brass)
 flush('Type90' if jp else 'M1')
# Netted and covered M1 variants.
cover=[dome(y+.002,w+.003,d+.003) for y,w,d in rings]
loft(cover,hbt,False);face(cover[-1],hbt)
flush('Cover')
for row in cover[2:6]:lace(row+[row[0]],.0016,web,4)
for i in range(0,32,2):lace([row[i] for row in cover[1:]],.0016,web,4)
flush('Net')
loft([oval(y,w,d,wear=.002) for y,w,d in [(.022,.097,.112),(.072,.105,.121),(.111,.088,.114),(.136,.043,.069),(.14,.013,.018)]],web)
loft([oval(.024,.096,.075,0,-.073),oval(.029,.097,.073,0,-.073)],leather)
loft([oval(y,w,d,n=24,wear=.005)[-6:]+oval(y,w,d,n=24,wear=.005)[:7] for y,w,d in ((-.13,.121,.123),(-.061,.105,.108),(.039,.101,.109))],web,False)
for s in (-1,1):bundle(s*.093,.042,-.033,.012,.012,.012,brass)
flush('FieldCap')
loft([oval(y,w,d,wear=.0027) for y,w,d in [(.013,.094,.109),(.036,.1,.115),(.054,.097,.113)]],cloth,False)
bundle(.035,.026,.106,.052,.042,.038,cloth)
for s in (-1,1):loft([oval(y,.015,.005,x,.11,10,.003) for y,x in [(.026,.035),(-.025,.04+s*.023),(-.088,.028+s*.028)]],cloth)
flush('Bandana')
loft([oval(y,w,d) for y,w,d in [(.012,.098,.114),(.05,.099,.116),(.1,.08,.103),(.131,.048,.061),(.137,.021,.027)]],leather)
for s in (-1,1):
 circ((s*.079,-.011,.01),(s*.102,-.011,.01),.049,ebony,20)
 circ((s*.101,-.011,.01),(s*.112,-.011,.01),.037,leather,20)
 lace([(s*.106,-.01,.01),(s*.093,.072,.013),(s*.049,.13,.016),(0,.143,.016)],.009,ebony)
 bundle(s*.041,.061,-.11,.084,.052,.022,brass)
 bundle(s*.041,.061,-.114,.077,.044,.024,lens)
 lace([(s*.073,.06,-.109),(s*.098,.061,-.031),(s*.097,.01,.018)],.003,brass)
lace([(.108,-.015,.015),(.108,-.04,-.066),(.025,-.069,-.111)],.0036,ebony)
bundle(.019,-.069,-.111,.037,.024,.023,ebony)
flush('Flight')
# Rest-space clothing (+Z front) attached to the shared skeleton in game.
for s in (-1,1):
 bundle(s*.096,1.332,.145,.115,.126,.045,hbt)
 bundle(s*.096,1.372,.169,.124,.052,.013,hbt)
 circ((s*.096,1.366,.173),(s*.096,1.366,.18),.007,ebony)
 face([(s*.032,1.46,.113),(s*.073,1.404,.158),(s*.147,1.49,.101),(s*.085,1.56,.05)],hbt)
for j in range(5):
 y=1.212+j*.052;z=.18-(y-1.25)**2*.72
 circ((0,y,z-.012),(0,y,z+.012),.007,ebony)
# Drape the sewn pockets over the convex chest. Roll the flap back at the
# top stitch and taper the side seam to eliminate a flat, sky-facing ledge.
def fit_pocket(x,y,z):
 if y>=1.405 or abs(x)<.023 or z<.10:return (x,y,z)
 t=min(1,max(0,(y-1.35)/.051))
 arc=(.183-.116*(y-1.26))*math.sqrt(max(.04,1-(x/.23)**2))
 tuck=.022*(max(0,(y-1.371)/.03)**1.13)
 return (x,y,arc+.005+.455*(z-.136)-tuck)
verts[:]=[fit_pocket(*p) for p in verts]
flush('Shirt')
# Fold lines wander around the torso instead of following rigid horizontal rings.
# Keep front and back seams aligned with the cross-straps in bind space.
profile=[(1.008,.193,.154),(1.035,.204,.17),(1.062,.218,.181),(1.085,.203,.17),(1.109,.198,.165),(1.137,.205,.17),(1.164,.207,.176),(1.212,.21,.18),(1.274,.214,.18),(1.34,.223,.17),(1.391,.232,.161),(1.427,.239,.151),(1.47,.231,.142),(1.5,.219,.13),(1.526,.191,.119),(1.55,.14,.108),(1.563,.09,.092)]
def panel(y,a):
 w,d=[np.interp(y,[p[0] for p in profile],[p[j] for p in profile]) for j in (1,2)]
 u=y-1.23
 side=sin(a)**2
 tension=math.exp(-((y-1.19)/.092)**2)
 fold=.0033*sin(15*a+u*4)*(.7+.35*sin(y*30+a*7))
 fold+=.0065*sin(106*u+4*sin(a*2+.1)+2*sin(5*a+8*u))*tension
 fold+=.0046*sin(u*75+4*cos(a*4+u*8))*side
 return ((w+fold)*sin(a),y+.005*sin(5*a+u*9),(d+fold)*cos(a))
loft([[panel(y,i*pi/24) for i in range(48)] for y in np.linspace(1.008,1.563,39)],hbt,False)
# Raised stitched placket, rolled collar and curved shoulder heads.
for s in (-1,1):
 lace([panel(y,s*.075) for y in np.linspace(1.1,1.45,13)],.0018,hbt,5)
 sleeve=[(1.317,.189,.051,.072),(1.356,.201,.061,.081),(1.405,.206,.067,.087),(1.455,.197,.071,.095),(1.489,.18,.069,.088),(1.511,.162,.062,.082),(1.526,.142,.048,.072),(1.533,.121,.027,.051)]
 loft([oval(y,w,d,s*x,.002,24,.002) for y,x,w,d in sleeve],hbt)
 lace([(s*.244,1.446,.063),(s*.227,1.494,.064),(s*.201,1.514,.051),(s*.146,1.534,.02),(s*.102,1.553,0)],.0028,hbt)
 loft([[((.112+dr)*sin(a),y-.046*cos(a)**3,(.109+dr)*cos(a)) for a in [s*i*pi/24 for i in range(1,25)]] for dr,y in ((.015,1.518),(.009,1.571),(.005,1.585),(-.003,1.589),(-.006,1.557))],hbt,False)
 lace([(s*.018,1.492,.126),(s*.059,1.452,.153),(s*.128,1.516,.097),(s*.119,1.563,.061)],.0038,hbt)
 for j in range(3):
  y=1.172+j*.043
  lace([panel(y+.01*sin(a*4+j),s*a) for a in np.linspace(.58+j*.08,1.66,9)],.0029,hbt,5)
flush('Blouse')
loft([oval(y,w,d) for y,w,d in [(1.057,.207,.175),(1.064,.213,.177),(1.121,.207,.175),(1.13,.199,.17)]],web,False)
bundle(0,1.094,.177,.059,.058,.021,brass)
for s in (-1,1):
 for i in range(2):
  x=s*(.066+i*.078);z=.172-i*.045
  bundle(x,1.103,z,.076,.142,.073,web)
  bundle(x,1.136,z+.039,.075,.055,.018,hbt)
  circ((x,1.128,z+.046),(x,1.128,z+.053),.006,brass)
 bundle(s*.176,1.088,-.032,.094,.116,.107,web)
loft([oval(y,w,d,.137,-.133,18) for y,w,d in [(1.003,.046,.039),(1.024,.074,.058),(1.132,.071,.058),(1.162,.031,.026),(1.184,.021,.02)]],web)
circ((.137,1.164,-.133),(.137,1.198,-.133),.021,ebony)
flush('Belt')
for s in (-1,1):
 p=[(s*.138,1.11,.145),(s*.12,1.23,.159),(s*.099,1.38,.161),(s*.115,1.481,.112),(s*.138,1.53,.032),(s*.126,1.53,-.057),(s*.106,1.4,-.168),(s*.145,1.08,-.122)]
 for a,b in zip(p,p[1:]):
  face([(a[0]-.023,*a[1:]),(a[0]+.023,*a[1:]),(b[0]+.023,*b[1:]),(b[0]-.023,*b[1:])],web)
 bundle(s*.1,1.38,.166,.042,.019,.011,brass)
flush('Brace')
bundle(0,1.29,-.198,.352,.379,.174,hbt)
bundle(0,1.214,-.273,.299,.173,.085,web)
for s in (-1,1):bundle(s*.108,1.303,-.289,.032,.31,.036,leather)
flush('Pack')
bundle(0,-.059,-.008,.333,.135,.045,hbt)
wave(flush('Flap',(0,0,0)),0,.13)
bundle(-.184,1.057,-.101,.078,.231,.19,leather)
for s in (-1,1):
 circ((s*.044,1.273,.205),(s*.044,1.4,.205),.036,ebony,16)
 circ((s*.044,1.269,.205),(s*.044,1.3,.205),.041,lens,16)
 lace([(s*.045,1.395,.2),(s*.075,1.452,.146),(s*.092,1.54,.044)],.005,leather)
 for j in (-1,1):bundle(s*.092+j*.008,1.453,.133,.008,.026,.008,trim)
flush('Captain')
for j in range(9):
 y=.208+j*.026;t=j/8
 loft([oval(y+dy,.092-t*.016,.086,.156-.024*t,-.062+.019*t,20,.003) for dy in (0,.029)],web,False)
flush('Puttee')
for j in range(5):circ((-.068,.095+j*.009,.055-j*.014),(.068,.095+j*.009,.055-j*.014),.003,trim)
flush('Cord')
for j in range(6):
 loft([oval(y,.071,.068,0,0,18,.003) for y in (j*.016,j*.016+.021)],trim,False)
flush('Bandage')
sc.frame_set(1)
bpy.ops.wm.save_as_mainfile(filepath=str(root/'source_assets/Wardrobe.blend'))
bpy.ops.export_scene.gltf(filepath=str(root/'Canopy/Source/assets/wardrobe.glb'),export_format='GLB',export_yup=True,export_animations=True,export_frame_range=True,export_force_sampling=True)

# Preserve multiplied paint tint on exporters that only traverse the texture link.
import json, struct
path=root/'Canopy/Source/assets/wardrobe.glb'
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

