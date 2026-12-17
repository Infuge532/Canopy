"""Original canopy macaw, in metres. 60Hz breathing, wing and tail motion.
Run in the Canopy Blender environment. --export rebakes the edited source.
"""
import bpy,math,json,os,sys
from mathutils import Vector,Quaternion
from math import sin,cos,pi,tau
from pathlib import Path
base=Path(__file__).resolve().parents[2]
src=base/'Canopy'/'Source'
source=base/'source_assets'/'FlightBird.blend'
ev=base/'evidence'/'world'
if '--export' in sys.argv:
 bpy.ops.wm.open_mainfile(filepath=str(source),load_ui=False)
else:
 bpy.ops.wm.read_factory_settings(use_empty=True)
 scene=bpy.context.scene;scene.render.fps=60;scene.render.fps_base=1;scene.frame_start=0;scene.frame_end=48
 desc={}
 def joint(name,start,end,parent='Body'):
  desc[name]=(Vector(start),Vector(end),parent)
 joint('Body',(0,-.06,0),(0,.08,0),None)
 joint('Gaze',(0,.09,.037),(0,.223,.043))
 joint('Fan',(0,-.119,.003),(0,-.52,-.017))
 for side,k in [(-1,'L'),(1,'R')]:
  joint('Wing'+k,(side*.046,.018,.019),(side*.262,.042,.024))
  joint('Tip'+k,(side*.262,.042,.024),(side*.541,-.065,.001),'Wing'+k)
 rig=bpy.data.objects.new('CanopyMacaw',bpy.data.armatures.new('Macaw'))
 scene.collection.objects.link(rig);bpy.context.view_layer.objects.active=rig
 bpy.ops.object.mode_set(mode='EDIT')
 for n,(a,b,parent) in desc.items():
  bone=rig.data.edit_bones.new(n);bone.head=a;bone.tail=b
  if parent:bone.parent=rig.data.edit_bones[parent]
 bpy.ops.object.mode_set(mode='OBJECT')
 points=[];paint=[];faces=[];mass=[]
 red=(174,40,17);cherry=(222,48,18);yellow=(247,183,43);blue=(28,82,147);dark=(18,34,55);cream=(234,217,167)
 def patch(pos,col,weights):
  points.append(tuple(pos));paint.append(tuple((min(c,255)/255)**2.2 for c in col)+(1,))
  mass.append(weights(pos) if callable(weights) else {weights:1})
 def loft(rows,color,weights,n=12):
  start=len(points)
  for j,(y,z,rx,rz) in enumerate(rows):
   for i in range(n):
    a=tau*i/n;x=rx*sin(a);h=z+rz*cos(a)
    tint=color(y) if callable(color) else color
    patch((x,y,h),[v*(.83+.17*cos(a)) for v in tint],weights)
    if j:
     k=start+j*n+i;l=start+j*n+(i+1)%n
     faces.append((k-n,l-n,l,k))
  faces.append([start+i for i in reversed(range(n))])
  faces.append([len(points)-n+i for i in range(n)])
 def sphere(center,radii,color,bone,n=8):
  start=len(points)
  loft([(center[1]+radii[1]*sin(t),center[2],radii[0]*cos(t),radii[2]*cos(t)) for t in [(j/6-.5)*pi*.98 for j in range(7)]],color,bone,n)
  for i in range(start,len(points)):points[i]=(points[i][0]+center[0],*points[i][1:])
 def neck(p):
  t=max(0,min(1,(p[1]-.048)/.105));return {'Body':1-t,'Gaze':t}
 loft([(-.23,.005,.016,.015),(-.168,0,.048,.041),(-.096,-.002,.071,.065),(0,.002,.082,.084),(.068,.006,.071,.074),(.122,.027,.059,.064),(.17,.054,.07,.068),(.204,.06,.06,.057),(.225,.05,.045,.046)],lambda y:red if y<0 else cherry,neck,18)
 loft([(.197,.053,.041,.039),(.237,.049,.047,.043),(.269,.037,.033,.035),(.282,.012,.013,.023),(.278,-.006,.004,.006)],lambda y:dark if y>.265 else cream,'Gaze')
 loft([(.208,.024,.038,.031),(.246,.018,.031,.026),(.269,.024,.019,.011)],dark,'Gaze')
 def feather(a,b,width,height,tint,bone):
  a,b=Vector(a),Vector(b)
  lateral=Vector((b.y-a.y,a.x-b.x,0)).normalized()
  start=len(points)
  for j,(t,w) in enumerate([(0,.32),(.28,.91),(.72,1),(.925,.67),(1,.085)]):
   for u in [-1,0,1]:
    p=a.lerp(b,t)+lateral*(w*width*u)
    p.z+=height*(1-t*t)*(1-.56*abs(u))-.005*t
    patch(p,[c*(.77+.22*(u==0)+.14*t) for c in tint],bone)
    k=len(points)-1
    if u>-1 and j>0:faces.append((k-4,k-3,k,k-1))
 for s,d in [(-1,'L'),(1,'R')]:
  for pos,radii,color in [((s*.055,.177,.057),(.018,.042,.034),cream),((s*.072,.185,.065),(.006,.012,.011),dark),((s*.077,.187,.068),(.003,.003,.003),(245,240,223))]:sphere(pos,radii,color,'Gaze')
  for i in range(3):
   feather((.011*s,-.107,0),(s*(.021+i*.027),-.576+i*.088,-.03-i*.015),.026,.012,[red,blue,dark][i],'Fan')
  side='Wing'+d
  def fan(p):
   t=max(0,min(1,(abs(p[0])-.179)/.142));return {side:1-t,'Tip'+d:t}
  sphere((s*.128,.027,.028),(.139,.079,.028),cherry,fan,10)
  for i in range(10):
   feather((s*(.138+.016*i),.022+i*.005,.014),(s*(.13+i*.049),-.198+i*.013,-.004+i*.002),.041,.013,blue if i<6 else dark,fan)
  for i in range(9):
   feather((s*(.056+.023*i),.048,.019),(s*(.095+i*.044),-.115+i*.007,.015),.036,.024,yellow if i<5 else blue,fan)
  for i in range(8):
   feather((s*(.052+.023*i),.066,.03),(s*(.077+i*.032),-.067+.012*i,.038),.038,.015,red if i<6 else cherry,fan)
  for i in range(4):
   feather((s*.036,-.049,-.011),(s*(.046+.006*i),-.26-.026*i,-.026+.01*i),.024,.013,blue,'Fan')
 geom=bpy.data.meshes.new('Macaw | contiguous skin')
 geom.from_pydata(points,[],faces);geom.update()
 for f in geom.polygons:f.use_smooth=True
 colors=geom.color_attributes.new(name='Plumage',domain='POINT',type='FLOAT_COLOR')
 geom.color_attributes.active_color=colors
 for p,c in zip(colors.data,paint):p.color=c
 mat=bpy.data.materials.new('Macaw | flight plumage');mat.use_nodes=True
 nodes=mat.node_tree.nodes;pbr=nodes.get('Principled BSDF')
 pbr.inputs['Base Color'].default_value=(1,1,1,1);pbr.inputs['Roughness'].default_value=.796
 attr=nodes.new('ShaderNodeVertexColor');attr.layer_name='Plumage'
 mat.node_tree.links.new(attr.outputs['Color'],pbr.inputs['Base Color'])
 geom.materials.append(mat)
 bird=bpy.data.objects.new('FlightBird',geom);scene.collection.objects.link(bird);bird.parent=rig
 # Reserve a non-overlapping UV0 for future paint layers. Plumage uses
 # per-vertex color today and the same unwrap is available to the game.
 bpy.ops.object.select_all(action='DESELECT')
 bpy.context.view_layer.objects.active=bird;bird.select_set(True)
 bpy.ops.object.mode_set(mode='EDIT')
 bpy.ops.mesh.select_all(action='SELECT')
 bpy.ops.uv.smart_project(angle_limit=math.radians(59),island_margin=.004,correct_aspect=True,scale_to_bounds=True)
 bpy.ops.object.mode_set(mode='OBJECT')
 geom.uv_layers.active.name='UV0'
 bird.modifiers.new('Flight deformation','ARMATURE').object=rig
 groups={n:bird.vertex_groups.new(name=n) for n in desc}
 for i,weights in enumerate(mass):
  for n,w in weights.items():
   if w>0:groups[n].add([i],w,'REPLACE')
 rig.animation_data_create();rig.animation_data.action=bpy.data.actions.new('Flight')
 def pose(n,axis,angle,frame):
  obj=rig.pose.bones[n];q=obj.bone.matrix_local.to_quaternion()
  obj.rotation_mode='QUATERNION';obj.rotation_quaternion=q.inverted()@Quaternion(axis,angle)@q
  obj.keyframe_insert('rotation_quaternion',frame=frame)
 for f in range(49):
  a=tau*f/48
  pose('Body',(1,0,0),.033*cos(a+.34),f)
  pose('Gaze',(1,0,0),-.063*cos(a+.14),f)
  pose('Fan',(1,0,0),.131*sin(a+.86),f)
  for s,d in [(-1,'L'),(1,'R')]:
   pose('Wing'+d,(0,1,0),-s*(.601*sin(a)-.08*cos(2*a)),f)
   pose('Tip'+d,(0,1,0),-s*(.32*sin(a-.95)-.129),f)
 bpy.ops.object.camera_add(location=(1.04,1.54,.46))
 cam=scene.camera=bpy.context.object;cam.data.lens=58
 cam.rotation_euler=(Vector((0,-.08,0))-cam.location).to_track_quat('-Z','Y').to_euler()
 for loc,power in [((.51,.55,1.62),82),((-.62,-1,.43),53)]:
  bpy.ops.object.light_add(type='AREA',location=loc)
  ob=bpy.context.object;ob.data.energy=power;ob.data.size=1.65
  ob.rotation_euler=(-ob.location).to_track_quat('-Z','Y').to_euler()
 scene.world=bpy.data.worlds.new('Open sky');scene.world.color=(.21,.28,.32)
 scene.render.engine='CYCLES';scene.cycles.samples=5;scene.cycles.use_denoising=True
 scene.render.resolution_x=720;scene.render.resolution_y=460;scene.render.resolution_percentage=100
 scene.frame_set(8)
 bpy.context.preferences.filepaths.save_version=0
 bpy.ops.wm.save_as_mainfile(filepath=str(source),compress=True)
scene=bpy.context.scene
tmp=src/'cache'/'bird-export.glb'
bpy.ops.export_scene.gltf(filepath=str(tmp),export_format='GLB',export_animations=True,export_animation_mode='ACTIONS',export_frame_range=False,export_frame_step=1,export_force_sampling=True,export_skins=True,export_materials='EXPORT',export_vertex_color='ACTIVE',export_yup=True)
blob=tmp.read_bytes()
g=json.loads(blob[20:20+int.from_bytes(blob[12:16],'little')])
assert len(g['meshes'])==len(g['skins'])==len(g['animations'])==1
assert g['animations'][0]['name']=='Flight' and scene.render.fps==60
assert 'TEXCOORD_0' in g['meshes'][0]['primitives'][0]['attributes']
os.replace(tmp,src/'assets'/'flightBird.glb')
if '--render' in sys.argv:
 for f in (4,13,29):
  scene.frame_set(f);scene.render.filepath=str(ev/f'bird-blender-{f:02}.png');bpy.ops.render.render(write_still=True)
