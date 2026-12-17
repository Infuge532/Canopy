"""Restore the intended loop from the legacy donor in Blender. Keep key times and bone IDs.
The original GLB is retained unaltered. Runtime uses the same repaired quaternion
arrays before rest-space conversion. Angles are checked on the complete tracks."""
from pathlib import Path
import math,json,gzip,base64,struct
import bpy
from mathutils import Quaternion,Vector
root=Path(__file__).resolve().parents[2]
src=root/'Canopy/Source'
out=root/'evidence/motion'
buf=bytearray(base64.b64decode(json.loads(gzip.decompress((src/'packed/DATA.json.gz').read_bytes()))['rig']))
n=struct.unpack_from('<I',buf,12)[0]
doc=json.loads(buf[20:20+n])
patch={}
stats={}
def angle(p,q):
 return math.degrees(2*math.acos(min(1,abs(p.dot(q)))))
def blend(a,b,t):
 return a.slerp(b,t*t*(3-2*t))
def read(index):
 acc=doc['accessors'][index]
 view=doc['bufferViews'][acc['bufferView']]
 assert acc['type']=='VEC4' and acc['componentType']==5126 and view.get('byteStride',16)==16
 start=28+n+view.get('byteOffset',0)+acc.get('byteOffset',0)
 samples=[]
 for i in range(acc['count']):
  x,y,z,w=struct.unpack_from('<ffff',buf,start+i*16)
  samples.append(Quaternion((w,x,y,z)).normalized())
 return start,samples
# Replace the invalid twist during swing, leaving stance and contact unchanged.
# Right running foot crosses the loop boundary. A rest-space toe-down arc
# connects toe-off and landing instead of reversing through the ankle.
windows={('mocap_walk_F','LeftFoot'):(19,28),('mocap_walk_F','RightFoot'):(2,9),
 ('mocap_run_F','LeftFoot'):(6,17),('mocap_run_F','RightFoot'):(18,7)}
for clip in doc['animations']:
 key=clip['name'].split('@')[0]
 if key not in ('crouch_idle','jump_loop','mocap_walk_F','mocap_run_F'):continue
 for channel in clip['channels']:
  if channel['target']['path']!='rotation':continue
  name=doc['nodes'][channel['target']['node']]['name'].replace(':','')
  start,s=read(clip['samplers'][channel['sampler']]['output'])
  before=max(angle(p,q) for p,q in zip(s,s[1:]))
  if key in ('crouch_idle','jump_loop') and before>6 and len(s)>10:
   # The import recursively snapped each child to an invalid parent during pre-roll.
   for i in range(8):s[i]=blend(s[-1],s[8],i/8)
  elif (key,name[9:]) in windows:
   lo,hi=windows[(key,name[9:])]
   period=len(s)-1
   span=(hi-lo)%period
   middle=Quaternion((.89,.445,-.06 if 'Left' in name else .06,-.025)).normalized()
   for i in range(1,span):
    t=i/span
    s[(i+lo)%period]=blend(s[lo],middle,t*2) if t<.5 else blend(middle,s[hi],t*2-1)
   if hi<lo:s[-1]=s[0].copy()
  else:continue
  values=[]
  for i,q in enumerate(s):
   if i and q.dot(s[i-1])<0:q.negate()
   v=[q.x,q.y,q.z,q.w]
   struct.pack_into('<ffff',buf,start+16*i,*v)
   values.extend(v)
  after=max(angle(p,q) for p,q in zip(s,s[1:]))
  stats[key+'/'+name]=[round(before,3),round(after,3)]
  patch.setdefault(key,{})[name]=values
assert sum('Foot' in n for k in ('mocap_walk_F','mocap_run_F') for n in patch[k])==4
assert all(v[1]<22 for v in stats.values()),stats
(src/'cast/locomotion-repair.json').write_text(json.dumps(patch,separators=(',',':')))
(out/'loop-check.json').write_text(json.dumps(stats,indent=2))
print(len(stats),'tracks',max(v[0] for v in stats.values()),max(v[1] for v in stats.values()),flush=True)
stage=src/'Checks/Locomotion.glb'
stage.write_bytes(buf)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene;sc.render.fps=60;sc.render.fps_base=1
bpy.ops.import_scene.gltf(filepath=str(stage))
rig=next(o for o in sc.objects if o.type=='ARMATURE')
rig.animation_data_clear();rig.animation_data_create()
for obj in list(sc.objects):
 if obj.type=='MESH' and obj.parent!=rig:bpy.data.objects.remove(obj,do_unlink=True)
for a in list(bpy.data.actions):
 if a.name.split('@')[0] not in patch:bpy.data.actions.remove(a,do_unlink=True)
 else:a.use_fake_user=True
assert len(bpy.data.actions)==4
mat=bpy.data.materials.new('Clay');mat.diffuse_color=(.42,.48,.45,1)
for o in sc.objects:
 if o.type=='MESH':
  for slot in o.material_slots:slot.material=mat
def orient(o):
 o.rotation_euler=(Vector((0,0,.85))-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(2.6,-3.8,1.98))
cam=sc.camera=bpy.context.object;cam.data.type='ORTHO';cam.data.ortho_scale=2.5;orient(cam)
for p,w in [((1,-3,4),350),((-2,1,3),230)]:
 bpy.ops.object.light_add(type='AREA',location=p)
 lamp=bpy.context.object;lamp.data.energy=w;lamp.data.size=3;orient(lamp)
sc.world=bpy.data.worlds.new('Studio');sc.world.color=(.085,.1,.11)
sc.render.engine='CYCLES';sc.cycles.samples=4;sc.cycles.use_denoising=True
sc.render.threads_mode='FIXED';sc.render.threads=3;sc.render.resolution_x=640;sc.render.resolution_y=570;sc.render.resolution_percentage=100
bpy.context.preferences.filepaths.save_version=0
for a in bpy.data.actions:
 name=a.name.split('@')[0];rig.animation_data.action=a
 sc.frame_start=0;sc.frame_end=int(a.frame_range[1]);sc.frame_set({'jump_loop':2,'crouch_idle':1,'mocap_walk_F':48,'mocap_run_F':1}[name])
 sc.render.filepath=str(out/('Blender-'+name+'.png'))
 bpy.ops.render.render(write_still=True)
bpy.ops.wm.save_as_mainfile(filepath=str(root/'source_assets/Locomotion.blend'),compress=True)
