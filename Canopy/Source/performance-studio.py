"""Canopy performance set. Run with bpy 5.2 from Canopy/Source.
Generate the character reference with door-reference.cjs once before rebuilding.
The scene has a performance armature, editable director curves and a camera.
All motion is evaluated in Blender before export, sampling at 60 Hz.
"""
import bpy,json,math
from mathutils import Vector as V,Quaternion as Q,Matrix,Euler
from pathlib import Path
from math import pi,sqrt,sin,cos
base=Path(__file__).parent
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene;scene.render.fps=60
scene.render.resolution_x=1152;scene.render.resolution_y=704
scene.render.engine='CYCLES';scene.cycles.samples=6
scene.render.use_motion_blur=True;scene.render.motion_blur_shutter=.36
bones=json.loads((base/'cast/door-reference.json').read_text())
C=Q((1,0,0),pi/2)
I=C.inverted()
names=[r[0] for r in bones]
assert len(set(names))==len(bones)
P={n:V(p) for n,j,p,q,*_ in bones}
parent={n:names[j] if j>=0 else None for n,j,*_ in bones}
rest={n:Q((q[3],*q[:3])).normalized() for n,j,p,q,*_ in bones}
arm=bpy.data.armatures.new('Performance skeleton')
rig=bpy.data.objects.new('CANOPY | retargeted field suit',arm);scene.collection.objects.link(rig)
bpy.context.view_layer.objects.active=rig;rig.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
for n,j,*_ in bones:
 b=arm.edit_bones.new(n);b.head=C@P[n]
 kids=[k for k in names if parent[k]==n and (P[k]-P[n]).length>.01]
 off=P[kids[0]]-P[n] if kids else V((0,.038,0))
 if off.length>.52:off=V((0,.07,0))
 b.tail=b.head+C@off
 if j>=0:b.parent=arm.edit_bones[names[j]]
bpy.ops.object.mode_set(mode='OBJECT')
rot={b.name:b.matrix_local.to_quaternion() for b in arm.bones}
def material(n,rgb):
 m=bpy.data.materials.new(n);m.diffuse_color=(*rgb,1);return m
mats=[material('Slate',(.073,.091,.10)),material('Canvas',(.22,.24,.153)),material('Webbing',(.14,.13,.09)),material('Clay',(.43,.35,.24))]
def sculpt():
 data=json.loads((base/'Checks/door-mesh.json').read_text())
 for idx,(name,points,faces,joints,weights) in enumerate(data):
  mesh=bpy.data.meshes.new(name)
  mesh.from_pydata([(-x,z,y) for x,y,z in zip(*[iter(points)]*3)],[],list(zip(*[iter(faces)]*3)))
  mesh.update()
  ob=bpy.data.objects.new(name,mesh);scene.collection.objects.link(ob)
  ob.parent=rig;ob.modifiers.new('Skin','ARMATURE').object=rig
  groups=[ob.vertex_groups.new(name=n) for n in names]
  for k,w in enumerate(weights):
   if w>0:groups[joints[k]].add([k//4],w,'REPLACE')
  for f in mesh.polygons:f.use_smooth=True
  ob.data.materials.append(mats[[0,3,2,1,1,1,0,2,0,0,0,2,2,2][idx%14]])
sculpt()
def box(name,coord,dims,mat):
 bpy.ops.mesh.primitive_cube_add(size=1,location=coord)
 a=bpy.context.object;a.name=name;a.dimensions=dims;a.data.materials.append(mats[mat])
 return a
box('Stage',(0,-.3,-.036),(6,4,.072),0)
for i in (-1,1):box('Doorpost',(i*.96,1,1.2),(.14,.19,2.4),2)
box('Lintel',(0,1,2.34),(2,.19,.18),1)
doors=[]
for s in (-1,1):
 leaf=box('Door '+str(s),(s*.88,1.04,1.135),(.88,.054,2.27),3)
 for v in leaf.data.vertices:v.co.x-=s*.5
 doors.append(leaf)
bpy.ops.object.camera_add()
camera=bpy.context.object;scene.camera=camera;camera.data.lens=35
for x,y,z,strength in [(2,-3,4,180),(-2,.55,3.5,120)]:
 bpy.ops.object.light_add(type='AREA',location=(x,y,z));l=bpy.context.object
 l.data.energy=strength;l.data.shape='DISK';l.data.size=3
 l.rotation_euler=(V((0,0,1))-l.location).to_track_quat('-Z','Y').to_euler()
def control(n):
 c=bpy.data.objects.new(n,None);c.empty_display_type='SPHERE';c.empty_display_size=.032;scene.collection.objects.link(c)
 return c
left,right,body,attitude,reach,free,view,tool=[control(s) for s in ['Support foot','Moving foot','Center of mass','Ribcage','Hand R','Hand L','Camera carriage','Prop tilt']]
clips=[('Threshold | weight transfer',106,59),('Threshold | short pulse',96,54),('Threshold | double swing',138,83),('Patrol | protected step',62,0),('Patrol | exhausted',85,0),('Patrol | release and yield',108,0),('Patrol | retreat',48,0)]
def curve(ob,keys):
 for row in keys:
  f,*values=row
  v=V(values[:3]);ob.location=C@v;ob.keyframe_insert('location',frame=offset+f)
  ob.rotation_euler=values[3:] if len(values)>3 else (0,0,0)
  ob.keyframe_insert('rotation_euler',frame=offset+f)
def pos(ob):return I@ob.location
def eul(ob):return ob.rotation_euler.copy()
def turn(x=0,y=0,z=0):return Euler((x,y,z),'YXZ').to_quaternion()
def author(m,L,b):
 # Axis convention here is the game's actor frame. Negative Z faces the opening.
 if m==0:
  curve(body,[(0,.016,.989,.056),(12,-.016,.956,.043),(23,-.092,.953,-.024),(37,-.147,.999,-.067),(50,-.134,1.006,-.114),(57,-.099,.999,-.102),(60,-.092,.994,-.096),(63,-.119,.98,-.112),(72,-.14,.962,-.087),(81,-.092,.94,-.137),(87,-.068,.913,-.177),(98,.006,.974,-.214),(L,.016,.988,-.208)])
  curve(left,[(0,-.184,.128,-.054,0,.17,0),(8,-.183,.161,-.097,.07,.25,0),(17,-.189,.128,-.169,0,.285,0),(93,-.189,.128,-.169,0,.285,0),(L,-.189,.128,-.169,0,.285,0)])
  curve(right,[(0,.203,.125,.163),(23,.203,.125,.163),(30,.19,.188,.121,-.47,0,0),(40,.149,.394,.004,-.42,0,0),(48,.118,.589,-.165,.11,-.05,0),(53,.106,.683,-.366,.43,0,0),(57,.098,.838,-.712,1.04,0,0),(59,.105,.904,-.824,1.36,0,0),(61,.106,.92,-.816,1.37,0,0),(66,.149,.759,-.522,.79,.03,0),(73,.192,.48,-.238,-.048,0,0),(81,.226,.225,-.278,-.25,0,0),(86,.226,.125,-.31),(L,.226,.125,-.31)])
  curve(attitude,[(0,-.074,-.19,.015),(17,-.217,-.09,.106),(33,-.084,.18,.14),(47,.132,.213,.127),(56,.246,.27,.039),(61,.16,.192,.045),(71,.013,.023,.096),(86,-.247,-.17,.036),(96,-.18,-.222,-.043),(L,-.113,-.115,-.013)])
  curve(reach,[(0,.28,1.19,-.234),(26,.326,1.24,-.243),(43,.353,1.18,-.067),(61,.433,1.354,.07),(77,.332,1.19,-.094),(88,.289,1.147,-.346),(L,.234,1.232,-.498)])
  curve(free,[(0,-.179,1.262,-.34),(21,-.213,1.327,-.447),(38,-.526,1.269,-.309),(57,-.542,1.23,-.334),(70,-.485,1.265,-.424),(90,-.247,1.186,-.61),(L,-.19,1.235,-.556)])
 elif m in (1,2):
  curve(left,[(0,-.187,.128,-.115),(L,-.187,.128,-.115)])
  curve(right,[(0,.214,.125,.152),(int(.8*L),.214,.125,.152),(int(.9*L),.219,.208,.045,-.22,0,0),(L,.202,.125,-.113)])
  if m==1:
   curve(body,[(0,.026,.988,.112),(19,-.032,.934,.059),(29,-.046,.949,.041),(34,-.032,.964,.095),(47,-.039,.947,.039),(56,-.019,.965,.099),(70,-.04,.934,.011),(L,-.01,.967,-.097)])
   curve(attitude,[(0,-.112,-.18,.01),(23,-.246,-.23,.049),(31,-.223,-.248,.031),(34,-.134,-.213,.022),(49,-.244,-.218,.04),(57,-.136,-.19,.03),(73,-.26,-.218,.041),(L,-.137,-.082,0)])
   curve(tool,[(0,-.61,0,0),(25,-.013,0,0),(31,0,0,0),(33,.142,.075,0),(40,-.012,0,0),(53,0,0,0),(56,.153,.07,0),(66,-.022,0,0),(L,-.405,0,0)])
   curve(reach,[(0,.143,1.21,-.183),(L,.134,1.19,-.26)])
   curve(free,[(0,-.07,1.1,-.313),(L,-.09,1.21,-.41)])
  else:
   curve(body,[(0,0,.993,.05),(19,.082,.984,.057),(34,-.058,.937,-.147),(46,-.056,.955,-.086),(65,.082,.99,.048),(83,-.075,.926,-.156),(95,-.062,.937,-.139),(115,.009,.963,-.024),(L,-.021,.975,-.091)])
   curve(attitude,[(0,-.14,0,.02),(21,-.011,-.445,-.118),(34,-.312,.289,.14),(47,-.219,.29,.087),(65,.026,-.514,-.128),(83,-.342,.296,.144),(96,-.278,.239,.079),(L,-.13,-.116,0)])
   curve(reach,[(0,.325,1.177,-.212),(20,.421,1.745,.052),(26,.38,1.68,-.249),(34,.154,1.254,-.699),(39,.165,1.188,-.67),(52,.268,1.322,-.382),(66,.446,1.82,.028),(75,.389,1.702,-.308),(83,.106,1.151,-.71),(89,.117,1.118,-.664),(112,.317,1.041,-.251),(L,.232,1.09,-.317)])
   curve(free,[(0,-.204,1.25,-.296),(21,-.193,1.318,-.341),(36,-.394,1.085,-.212),(67,-.204,1.364,-.287),(83,-.388,1.106,-.201),(L,-.203,1.17,-.438)])
   curve(tool,[(0,-.26,0,0),(21,.7,0,0),(34,-1.49,0,0),(42,-1.47,0,0),(65,.87,0,0),(83,-1.61,0,0),(93,-1.53,0,0),(L,-.62,0,0)])
 else:
  curve(body,[(0,.012,.987,.034),(L//2,-.018,.955,.018),(L,.012,.987,.034)])
  curve(left,[(0,-.161,.128,-.102),(L,-.161,.128,-.102)])
  curve(right,[(0,.174,.125,.132),(L,.174,.125,.132)])
  if m==3:
   curve(right,[(0,.174,.125,.132),(10,.175,.163,.21,-.14,.06,0),(20,.184,.219,.043,-.28,0,0),(32,.187,.144,-.143,.092,0,0),(39,.177,.126,-.105),(L,.174,.125,.132)])
   curve(left,[(0,-.161,.128,-.102),(32,-.16,.128,.172),(45,-.174,.23,.11,-.21,0,0),(55,-.16,.151,-.12,.1,0,0),(L,-.161,.128,-.102)])
   curve(body,[(0,.012,.987,.034),(21,-.064,.983,-.024),(37,.033,.918,-.048),(50,.037,.956,.026),(L,.012,.987,.034)])
  if m==3:curve(attitude,[(0,-.095,.01,.043),(14,-.143,.027,.129),(26,-.179,-.05,.167),(39,-.037,-.094,-.092),(50,-.085,.02,-.045),(L,-.095,.01,.043)])
  elif m==4:curve(attitude,[(0,-.281,-.109,.118),(28,-.343,-.072,.097),(62,-.226,-.059,.149),(L,-.281,-.109,.118)])
  else:curve(attitude,[(0,-.102,-.042,0),(L//3,-.176,.058,-.049),(L,-.092,.028,.039)])
  for c,s in [(free,-1),(reach,1)]:
   if m==5:curve(c,[(0,.14*s,1.192,-.28),(15,.277*s,1.053,-.24),(24,.414*s,1.178,-.152),(38+3*s,.44*s,1.53,-.17),(54+s*4,.339*s,1.835,-.096),(73,.3*s,1.758,-.156),(L,.358*s,1.787,-.119)])
   elif m==6:curve(c,[(0,.317*s,1.557,-.171),(L//2,.301*s,1.476,-.221),(L,.317*s,1.557,-.171)])
   else:curve(c,[(0,.256*s,1.17,-.271),(L,.256*s,1.17,-.271)])
 if m==5:curve(tool,[(0,0,0,0),(5,.12,.043,.018),(10,.55,.264,.037),(19,1.43,1,.06),(23,1.68,.942,.067),(29,1.57,1,.071),(L,1.57,1,.071)])
 elif m not in (1,2):curve(tool,[(0,0,0,0),(L,0,0,0)])
 curve(view,[(0,1.78,1.57,2.06),(int(L*.4),2.19,1.402,1.61),(max(b,1)+1,2.23,1.353,1.48),(max(b,1)+4,2.246,1.381,1.514),(L,1.391,1.597,1.959)] if m<3 else [(0,1.94,1.72,2.86),(L,1.94,1.72,2.86)])
 if m<3:
  for i,a in enumerate(doors):
   for frame,angle in [(0,0),(b,0),(b+14+i*3,1.605),(b+23+i*3,1.484),(b+33,1.552),(L,1.552)]:
    a.rotation_euler.z=(1 if i==0 else -1)*angle;a.keyframe_insert('rotation_euler',frame=offset+frame)
 else:
  for a in doors:a.rotation_euler.z=0;a.keyframe_insert('rotation_euler',frame=offset)
offset=1
for m,(name,L,b) in enumerate(clips):
 scene.timeline_markers.new(name,frame=offset)
 author(m,L,b)
 offset+=L+8
scene.frame_end=offset-8

# Two-link solve in the calibrated skin, then bake editable local keys.
major=['Hips','Spine','Spine1','Spine2','Neck','Head']+[s+k for s in ['Left','Right'] for k in ['Shoulder','Arm','ForeArm','Hand','UpLeg','Leg','Foot','ToeBase']]
def solve():
 D={names[0]:Q()};F={'Hips':pos(body)}
 x,y,z=pos(attitude)
 D['Hips']=turn(x*.28,-y*.45,z*.41)
 def put(n,q):
  p=parent[n];D[n]=q;F[n]=F[p]+D[p]@(P[n]-P[p])
 for n,k in [('Spine',.51),('Spine1',.76),('Spine2',1.)]:put(n,turn(k*x,k*y,k*z))
 put('Neck',turn(x*.48-.033,y*.37,z*.51));put('Head',turn(x*.25-.061,y*.24,z*.31))
 def limb(a,b,c,dest,pole,foot=None):
  put(a,Q());start=F[a];v=dest-start
  r1=P[b]-P[a];r2=P[c]-P[b]
  l,h=r1.length,r2.length
  span=min(l+h-.008,max(abs(l-h)+.005,v.length))
  ray=v.normalized()
  along=(l*l+span*span-h*h)/(2*span)
  elbow=ray*along+(pole-ray*pole.dot(ray)).normalized()*sqrt(max(0,l*l-along**2))
  D[a]=r1.rotation_difference(elbow)
  # Preserve the parent's swing and remove excess twist at the hinge.
  q=(D[a]@r2).rotation_difference(ray*span-elbow)@D[a]
  put(b,q)
  put(c,foot if foot is not None else q)
 for s,side,tip,h in [(1,'Right',right,reach),(-1,'Left',left,free)]:
  put(side+'Shoulder',turn(.42*x,.87*y,.47*z))
  p=pos(tip)
  limb(side+'UpLeg',side+'Leg',side+'Foot',p,V((s*.136,max(0,p.y-.133)*1.77,-1)),eul(tip).to_quaternion())
  put(side+'ToeBase',D[side+'Foot'])
  goal=pos(h);pole=V((s*.55,-1,.25))
  if m==1:
   angle,shift,_=pos(tool)
   prop=F['Spine2']+V((.092,.127,-.304+shift))
   goal=prop+turn(angle)@V((.024 if s==1 else -.048,-.074,.136 if s==1 else -.121))
  if m in (5,6):pole=V((s*.91,-.66,.19))
  limb(side+'Arm',side+'ForeArm',side+'Hand',goal,pole)
  if m in (5,6):D[side+'Hand']=turn(2.89,.17*s,.26*s)
 return F,D
out={'bones':major,'takes':[],'fps':60}
offset=1;last={}
for m,(title,L,contact) in enumerate(clips):
 track=[];support=[];gaps=[];lastQ={}
 for frame in range(L+1):
  scene.frame_set(frame+offset)
  F,D=solve()
  for n in major:
   b=rig.pose.bones[n];p=parent[n]
   q=rot[n].inverted()@C@D[p].inverted()@D[n]@I@rot[n]
   if n in last and q.dot(last[n])<0:q.negate()
   last[n]=q.copy();b.rotation_quaternion=q
   b.keyframe_insert('rotation_quaternion',frame=frame+offset,group=n)
   if n=='Hips':
    b.location=rot[n].inverted()@C@(F[n]-P[n])
    b.keyframe_insert('location',frame=frame+offset,group=n)
  camera.location=view.location
  camera.rotation_euler=(V((0,.39,1.004))-camera.location).to_track_quat('-Z','Y').to_euler()
  camera.keyframe_insert('location',frame=frame+offset);camera.keyframe_insert('rotation_euler',frame=frame+offset)
  bpy.context.view_layer.update()
  # Sample the actual evaluated Blender armature, including hierarchy.
  pose=rig.evaluated_get(bpy.context.evaluated_depsgraph_get()).pose
  qworld={names[0]:rest[names[0]]}
  for n in major:
   qworld[n]=I@pose.bones[n].matrix.to_quaternion()@rot[n].inverted()@C@rest[n]
  center=I@pose.bones['Hips'].head
  values=list(rest[names[0]].inverted()@center)
  for n in major:
   q=(qworld[parent[n]].inverted()@qworld[n]).normalized()
   if n in lastQ and lastQ[n].dot(q)<0:q.negate()
   lastQ[n]=q.copy()
   values.extend([q.x,q.y,q.z,q.w])
  values.extend([*pos(view),*pos(tool),abs(doors[0].rotation_euler.z),abs(doors[1].rotation_euler.z)])
  track.append([round(v,6) for v in values])
  if m==0 and 18<=frame<=90:
   support.append((I@pose.bones['LeftFoot'].head-pos(left)).length)
   gaps.append((I@pose.bones['RightFoot'].head-F['RightFoot']).length)
 if support:
  print('Planted ankle max error',max(support),'bake error',max(gaps))
  assert max(support)<.012 and max(gaps)<.001
 print(title,len(track))
 out['takes'].append(dict(label=title,beat=contact,frames=track))
 offset+=L+8
scene.frame_set(60);scene.frame_preview_start=1;scene.frame_preview_end=107;scene.use_preview_range=False
rig.animation_data.action.name='Canopy | 60 fps • full body performance'
bpy.ops.object.select_all(action='DESELECT');bpy.context.view_layer.objects.active=rig;rig.select_set(True)
for a in bpy.context.screen.areas:
 if a.type=='VIEW_3D':
  a.spaces.active.region_3d.view_perspective='CAMERA';a.spaces.active.overlay.show_overlays=False
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(base/'cast/Threshold.blend'),compress=True)
(base/'cast/threshold.json').write_text(json.dumps(out,separators=(',',':')))

