"""Edit the left glove in Blender 5.2. Run node hand-source.cjs first.
Coordinates match the Three.js palm frame (X dorsal, Y knuckles, Z pinky).
The .blend keeps the five keyed controls. The game uses their baked samples.
"""
from pathlib import Path
import json, math, bpy, bmesh
from mathutils import Vector
from math import sin,cos,pi,tau
bpy.ops.wm.read_factory_settings(use_empty=True)
project=Path(__file__).resolve().parents[2]
root=project/"Canopy"/"Source"
evidence=project/"evidence"/"motion"
data=json.loads((root/'cache/hand_source.json').read_text())
out=root/'cast'
scene=bpy.context.scene
scene.render.fps=60
def create(name,verts,faces):
 mesh=bpy.data.meshes.new(name)
 mesh.from_pydata(verts,[],faces);mesh.update()
 obj=bpy.data.objects.new(name,mesh);scene.collection.objects.link(obj)
 return obj
def material(name,color):
 m=bpy.data.materials.new(name)
 m.diffuse_color=(*color,1);m.use_nodes=True
 m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(*color,1)
 m.node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value=.84
 return m
base,opened,pinch,flat=data['position']
ids=data['ids'];remap={old:i for i,old in enumerate(ids)}
faces=[tuple(remap[n] for n in data['index'][i:i+3]) for i in range(0,len(data['index']),3)]
glove=create('Canopy | Glove, fitted',base,faces)
glove.data.materials.append(material('Waxed canvas',(.042,.038,.023)))
for p in glove.data.polygons:p.use_smooth=True
glove.shape_key_add(name='Closed')
# Link split UV seams so the same physical vertex receives the same controls.
weld=[tuple(round(x,5) for x in p) for p in base]
adj={k:set() for k in weld}
for face in faces:
 for i in face:adj[weld[i]].update(weld[j] for j in face)
for k in adj:adj[k].discard(k)
controls=[];weights=[]
for f,name in enumerate(('Thumb','Index','Middle','Ring','Pinky'),1):
 key=glove.shape_key_add(name=name)
 controls.append(key)
 w={k:0 for k in weld}
 for i,k in enumerate(weld):
  if data['finger'][i]==f:w[k]=1
 for _ in range(4):
  w={k:(.54*w[k]+.46*sum(w[n] for n in ns)/len(ns)) if ns else w[k] for k,ns in adj.items()}
 mask=[]
 for i,k in enumerate(weld):
  strength=round(w[k],3)
  if strength<.002:continue
  key.data[i].co=Vector(base[i]).lerp(Vector(flat[i]),strength)
  mask.extend([ids[i],int(round(strength*1000))])
 weights.append(mask)
# Dorsal panels and flexible stacked protection follow the grabbed palm.
points=[];polys=[];colors=[]
def spow(x,p):return math.copysign(abs(x)**p,x)
def surface(y,z):
 candidates=[v for v in base if v[0]>-.004]
 def d(v):return ((v[1]-y)**2+(v[2]-z)**2)
 near=sorted(candidates,key=d)[:5]
 return sum(v[0]/(d(v)+.000025) for v in near)/sum(1/(d(v)+.000025) for v in near)
def strip(rows,c,n,cap=False):
 start=len(points)
 for row in rows:points.extend(row)
 for k in range(len(rows)-1):
  for j in range(n):
   p=start+k*n;u=(j+1)%n
   polys.append((p+j,p+u,p+u+n,p+j+n));colors.append(c)
 if cap:
  polys.append(tuple(start+i for i in range(n)));colors.append(c)
  polys.append(tuple(start+(len(rows)-1)*n+i for i in range(n)));colors.append(c)
def patch(y,z,h,w,r,c,inset=0):
 rows=[]
 for scale,amount in ((1,-.002),(.98,.0007),(.83,r*.88),(.69,r)):
  row=[]
  for i in range(12):
   a=tau*i/12
   yy=y+scale*h*spow(cos(a),.52);zz=z+scale*w*spow(sin(a),.52)
   row.append((surface(yy,zz)+amount+inset,yy,zz))
  rows.append(row)
 strip(rows,c,12,True)
def cuff(y,width,r,c):
 rows=[]
 for k,s in ((-.5,.98),(-.39,1.02),(.39,1.02),(.5,.98)):
  row=[]
  for i in range(24):
   a=tau*i/24
   row.append((-.007+(.034+r)*s*spow(cos(a),.86),y+k*width,-.003+(.042+r)*s*spow(sin(a),.86)))
  rows.append(row)
 strip(rows,c,24)
cuff(.010,.050,.001,0);cuff(.017,.022,.002,1)
for y in [.005,.029]:cuff(y,.002,.0027,2)
patch(.021,-.003,.011,.032,.006,1,.014)
for i in range(6):patch(.021,-.024+i*.008,.007,.001,.002,2,.020)
patch(.062,-.005,.019,.027,.0032,0)
for j in range(3):patch(.052+.009*j,-.005,.0027,.022,.0016,1,.003)
for i,(z,y) in enumerate([(-.039,.108),(-.017,.114),(.005,.11),(.024,.1)]):
 patch(y,z,.020,.0108,.004,0)
 patch(y,z,.016,.009,.0051,2,.0038)
 for j in range(3):patch(y-.008+j*.008,z,.0015,.0066,.0011,1,.0085)
armor=create('Canopy | Dorsal pads, wrist strap and tread',points,polys)
palette=[(.044,.046,.038),(.072,.059,.041),(.064,.067,.061)]
for n,c in zip(['Neoprene','Olive webbing','Scuffed rubber'],palette):armor.data.materials.append(material(n,c))
for f,c in zip(armor.data.polygons,colors):f.material_index=c;f.use_smooth=True
bm=bmesh.new();bm.from_mesh(armor.data)
bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]);bmesh.ops.triangulate(bm,faces=bm.faces[:])
bm.to_mesh(armor.data);bm.free();armor.data.update()
# Sample nonuniform, finger-by-finger Blender shape key curves at 60 fps.
sequences={
 'rest':[(0,.042),(14,.081),(29,.031),(47,.065),(60,.042)],
 'relax':[(0,.012),(5,.032),(11,.133),(17,.094),(23,.046),(30,.012)],
 'brace':[(0,.021),(7,.14),(11,.083),(17,.026),(24,.018),(30,.021)],
 'grasp':[(0,.024),(6,.09),(10,.042),(13,.007),(19,.017),(30,.024)],
 'hold':[(0,.005),(13,.016),(22,.009),(30,.005)]}
ranges={};start=1
for label,seq in sequences.items():
 scene.timeline_markers.new(label,frame=start)
 for index,key in enumerate(controls):
  for t,v in seq:
   lag=[1,0,.7,1.65,2.3][index] if 0<t<seq[-1][0] else 0
   key.value=v*[.58,1.07,.87,.77,.55][index]
   key.keyframe_insert(data_path='value',frame=start+2*(t+lag))
 ranges[label]=(start,start+2*seq[-1][0])
 start+=2*seq[-1][0]+7
scene.frame_start=1;scene.frame_end=start-7
samples={}
for name,(a,b) in ranges.items():
 values=[]
 for t in range(a,b+1):
  scene.frame_set(t);values.append([round(k.value,5) for k in controls])
 samples[name]=values
scene.frame_set(1)
armor.data.calc_loop_triangles()
detail={'points':[round(n,6) for v in armor.data.vertices for n in v.co],
        'faces':[i for f in armor.data.loop_triangles for i in f.vertices],
        'colors':[f.material_index for f in armor.data.loop_triangles],
        'palette':palette}
result={'detail':detail,'weights':weights,'samples':samples,'topology':len(data['index'])}
# Fitted HBT oversleeve. Y=0 is the wrist, -Y follows ulna toward elbow.
# Gusset, placket, felled intersections and folded-back cuff share the pattern.
def clamp(a):return min(1,max(0,a))
def smooth(a):a=clamp(a);return a*a*(3-2*a)
def bell(v):return math.exp(-v*v)
def profile(t,d,r,fold):
 a=d+.008*sin(2*t+d*21)+.005*sin(t+d*17)
 forearm=smooth((d-.05)/.17)
 fullness=.006*cos(t*3+d*16)+.003*sin(t*6-d*12)+.0016*cos(t*10+d*25)
 compression=0
 for h,skew,depth,width in ((.066,.015,.007,.005),(.104,-.022,.009,.009),(.16,.033,.008,.008),(.233,-.062,.006,.012),(.29,.026,.006,.009),(.354,.043,.01,.011)):
  u=(a-h-skew*cos(t+h*22))/width
  compression+=depth*(.62*bell(u+1.14)+.49*bell(u-1.3)-bell(u))
 # Double felled seam along the dorsal forearm.
 seam=(.0016*bell(sin(t-.52-.28*d)/.082)+.0011*bell(sin(t-.677-.28*d)/.043))
 radius=r+(fullness+compression+seam)*fold
 y=-d+fold*(.003*sin(3*t+d*23)+.002*cos(t*6-.8))
 x=radius*cos(t)*(1+.078*forearm)-.006*forearm
 z=radius*sin(t)*(.947-.025*forearm)+.005*sin(d*11)
 return [x,y,z],max(.40,min(1.19,1+(compression*57+fullness*13+seam*69)*fold))
canvas=(.112,.123,.059);hem=(.069,.071,.035);gusset=(.027,.025,.019);stitch=(.34,.269,.143)
points=[];quads=[];rgb=[];uv=[]
def lathe(rows,n=64,angle=0,sweep=tau):
 start=len(points)
 for j,(d,r,c,f) in enumerate(rows):
  for i in range(n+1):
   t=angle+sweep*i/n
   p,v=profile(t,d,r,f)
   points.append(p);rgb.append([v*k for k in c])
   uv.append([t/tau,d/.40])
   if i and j:
    k=start+j*(n+1)+i
    quads.append((k-n-2,k-n-1,k,k-1))
lathe([(-.021,.001,gusset,0),(-.017,.030,gusset,0),(-.003,.037,gusset,0),(.011,.039,gusset,0),
 (.013,.042,hem,0),(.015,.046,canvas,0),(.017,.047,hem,0),(.019,.046,canvas,0),(.038,.049,canvas,.02),
 (.04,.049,hem,.05),(.042,.0495,canvas,.08),(.046,.0495,canvas,.12),(.048,.047,hem,.18),
 (.05,.052,hem,.23),(.054,.057,canvas,.54),(.057,.057,canvas,.79)]+
 [(.06+i*.0034,.057+.018*smooth(i/44)+.002*cos(i*.145),canvas,1) for i in range(102)]
 +[(.409,.071,hem,.34),(.412,.002,gusset,0)])
# Lifted tab with rolled edge, welt and rows of thread on tab and cuff.
lathe([(.017,.045,hem,0),(.018,.049,hem,0),(.020,.050,canvas,0),(.037,.052,canvas,.04),(.040,.051,hem,.06),(.041,.047,hem,.05)],25,-.62,2.26)
for d,r,n,start,span in ((.022,.0502,16,-.56,2.09),(.036,.0523,16,-.56,2.09),(.019,.0467,29,1.74,3.87),(.038,.0492,29,1.74,3.87)):
 for i in range(n):
  lathe([(d-.00068,r-.00052,hem,0),(d,r+.00033,stitch,0),(d+.00068,r-.00052,hem,0)],2,start+i*span/n,span*.64/n)
sleeve=create('Herringbone | Right and mirrored left sleeve',points,quads)
g=sleeve.data
colors=g.color_attributes.new(name='Fabric',type='FLOAT_COLOR',domain='POINT')
for i,c in enumerate(rgb):colors.data[i].color=(*c,1)
tex=g.uv_layers.new(name='Twill')
for l in g.loops:tex.data[l.index].uv=uv[l.vertex_index]
for p in g.polygons:p.use_smooth=True
g.calc_loop_triangles()
m=material('HBT | bias cut, olive drab',canvas)
tree=m.node_tree
a=tree.nodes.new('ShaderNodeVertexColor');a.layer_name='Fabric'
shader=tree.nodes.get('Principled BSDF')
tree.links.new(a.outputs[0],shader.inputs['Base Color'])
noise=tree.nodes.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=210
bump=tree.nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.41;bump.inputs['Distance'].default_value=.0012
tree.links.new(noise.outputs[0],bump.inputs['Height']);tree.links.new(bump.outputs[0],shader.inputs['Normal'])
g.materials.append(m)
result['hbt']={'p':[round(a,6) for v in g.vertices for a in v.co],
 'c':[round(x,5) for c in rgb for x in c],'uv':[round(x,5) for u in uv for x in u],
 'idx':[i for t in g.loop_triangles for i in t.vertices]}
result['fps']=60
runtime=json.dumps(result,separators=(',',':'))
if not (out/'handMotion.json').exists() or (out/'handMotion.json').read_text()!=runtime:(out/'handMotion.json').write_text(runtime)
# Reconstruct the fitted glove's actual joint chain in metres. Inverse bind
# matrices supply rests and lengths, MRTK supplies direction only, as in JS.
import gzip,base64,struct
from mathutils import Matrix
raw=base64.b64decode(json.loads(gzip.decompress((root/'packed/DATA.json.gz').read_bytes()))['field'])
size=struct.unpack_from('<I',raw,12)[0]
gltf=json.loads(raw[20:20+size]);skin=gltf['skins'][0]
acc=gltf['accessors'][skin['inverseBindMatrices']]
offset=28+size+acc.get('byteOffset',0)+gltf['bufferViews'][acc['bufferView']]['byteOffset']
rest={}
for k,i in enumerate(skin['joints']):
 name=gltf['nodes'][i]['name'].split('_')[0].replace('mixamorig:LeftHand','')
 flat=struct.unpack_from('<16f',raw,offset+64*k)
 matrix=Matrix([flat[i:i+4] for i in range(0,16,4)]).transposed().inverted()
 rest[name]=matrix.translation*.000000914
def frame(w,i,m,p):
 z=(p-i).normalized();x=(m-w).cross(z).normalized()
 return Matrix([x,z.cross(x),z])
toLocal=frame(rest[''],rest['Index1'],rest['Middle1'],rest['Pinky1'])
scale=.078/(rest['Index1']-rest['Pinky1']).length
grab={v['joint']:Vector(list(v['pose']['position'].values())) for v in json.loads((root/'cast/Grab.json').read_text())['items']}
poseAxes=frame(grab['Wrist'],grab['IndexKnuckle'],grab['MiddleKnuckle'],grab['PinkyKnuckle'])
arm=bpy.data.armatures.new('Canopy | hand controls')
ob=bpy.data.objects.new('Left arm, mirror in game',arm);scene.collection.objects.link(ob)
bpy.context.view_layer.objects.active=ob;ob.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
def makebone(name,h,t,parent=None,axis=None):
 bone=arm.edit_bones.new(name);bone.head=h;bone.tail=t;bone.parent=parent
 bone.align_roll(axis if axis is not None else Vector((0,0,1)))
 return bone
fore=makebone('mixamorigLeftForeArm',(0,-.403,0),(0,0,0))
palm=makebone('mixamorigLeftHand',(0,0,0),(0,.104,0),fore)
chains=[]
for digit in ['Thumb','Index','Middle','Ring','Pinky']:
 names=['ThumbMetacarpalJoint','ThumbProximalJoint','ThumbDistalJoint','ThumbTip'] if digit=='Thumb' else [digit+s for s in ['Knuckle','MiddleJoint','DistalJoint','Tip']]
 h=toLocal@(rest[digit+'1']-rest[''])*scale
 control=[]
 for i in range(3):
  axis=poseAxes@(grab[names[i+1]]-grab[names[i]])
  length=(rest[digit+str(i+2)]-rest[digit+str(i+1)]).length*scale
  t=h+axis.normalized()*length
  control.append((h.copy(),t.copy()));h=t
 chains.append(control)
 parent=palm
 for i,(h,t) in enumerate(control):
  # +X is toward the inside of the curled finger, Z aligned in its flexion plane.
  tangent=(t-h).normalized()
  normal=(control[i+1][1]-t) if i<2 else control[i-1][0]-h
  normal=(normal-tangent*normal.dot(tangent)).normalized()
  parent=makebone('mixamorigLeftHand'+digit+str(i+1),h,t,parent,normal)
bpy.ops.object.mode_set(mode='OBJECT');arm.show_axes=True;arm.display_type='STICK'
for b in ob.pose.bones:
 if b.name[-1].isdigit():
  b.rotation_mode='XYZ';c=b.constraints.new('LIMIT_ROTATION')
  c.owner_space='LOCAL';c.use_limit_x=c.use_limit_y=c.use_limit_z=True
  c.min_x=-.26;c.max_x=.11;c.use_transform_limit=True
def weights_for(obj):
 obj.modifiers.new('Glove deformation','ARMATURE').object=ob
 for b in arm.bones:obj.vertex_groups.new(name=b.name)
weights_for(sleeve);weights_for(glove);weights_for(armor)
sleeve.vertex_groups[0].add(list(range(len(sleeve.data.vertices))),1,'REPLACE')
armor.vertex_groups[1].add(list(range(len(armor.data.vertices))),1,'REPLACE')
for i,vertex in enumerate(glove.data.vertices):
 f=data['finger'][i]
 if not f:
  glove.vertex_groups[1].add([i],1,'REPLACE')
  continue
 d=[]
 for h,t in chains[f-1]:
  v=t-h;k=clamp((vertex.co-h).dot(v)/max(v.length_squared,1e-8))
  d.append(1/((vertex.co-h-v*k).length_squared+.000023)**2)
 for j,w in enumerate(d):glove.vertex_groups[2+(f-1)*3+j].add([i],w/sum(d),'REPLACE')
print('Armature',len(arm.bones),'bones, limits',sum(len(b.constraints) for b in ob.pose.bones))

for v in glove.data.materials:v.diffuse_color=(.055,.049,.032,1)
def aim(o,target):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
def lamp(pos,power,size):
 bpy.ops.object.light_add(type='AREA',location=pos)
 a=bpy.context.object;a.data.energy=power;a.data.shape='DISK';a.data.size=size;aim(a,(0,-.12,0))
lamp((.44,.28,.48),8,.4);lamp((-.13,.34,-.39),4,.39);lamp((-.31,-.56,.22),8,.34)
scene.world=bpy.data.worlds.new('Neutral');scene.world.color=(.115,.129,.149)
bpy.ops.object.camera_add(location=(.711,.09,.22))
cam=scene.camera=bpy.context.object;cam.data.type='ORTHO';cam.data.ortho_scale=.715
aim(cam,(0,-.116,-.011));cam.rotation_euler.rotate_axis('Z',-.13)
scene.render.engine='CYCLES';scene.cycles.samples=7;scene.cycles.use_denoising=True
scene.render.threads_mode='FIXED';scene.render.threads=3;scene.render.resolution_x=980;scene.render.resolution_y=520
scene.render.resolution_percentage=100;scene.render.filepath=str(evidence/'Blender-Sleeve.png')
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(project/'source_assets'/'Canopy_Hands.blend'),compress=True)
bpy.ops.render.render(write_still=True)
print('SLEEVE',len(points),'vertices',len(g.loop_triangles),'triangles',len(samples),'actions')
