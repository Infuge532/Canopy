"""Canopy gait accents and paired stroke in camera-local metres at 60 Hz.
Run from Canopy/Source using cache/blender/python.exe ../../tools/blender/Stride.py
All keys are Blender curves. Runtime solves collisions, floor contacts and wrist constraints.
"""
import bpy,json,math
from pathlib import Path
from mathutils import Vector
root=Path(__file__).resolve().parents[2]
out=root/'evidence/05/motion'
out.mkdir(parents=True,exist_ok=True)
src=root/'Canopy/Source/src/strideArt.js'
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene;s.render.fps=60;s.render.fps_base=1
def node(name):
 o=bpy.data.objects.new(name,None);s.collection.objects.link(o)
 o.empty_display_type='ARROWS';o.empty_display_size=.04;o.rotation_mode='ZXY'
 return o
# Each row encodes a keyframe and up to three transform pairs.
# Lens [lateral,vertical,depth,pitch,yaw,roll]. Gear and body pairs are local.
takes={
 'Slide':[
 (0,0,0,0,0,0,0),
 (5,.008,-.031,.014,-.026,.006,.028, -.013,.016,.014,.01, .05,.03),
 (11,.016,-.059,.023,-.043,.012,.069813, -.018,.032,.031,.061,.09,.103),
 (21,.013,-.028,.025,-.022,.014,.065, -.009,.022,.028,.044,.066,.076),
 (32,.009,-.015,.014,-.008,.007,.043, -.003,.01,.012,.02,.022,.031),
 (39,.005,-.009,.006,.009,.002,.019, 0,.002,0,0,0,0),
 (46,0,.003,0,.003,0,-.001),(48,0,0,0,0,0,0)],
 'Lean':[(0,0,0,0,0,0,0),(5,.113,-.006,0,0,0,-.101, .006,-.003,0,0,-.011,.045),
 (12,.262,-.031,.018,.007,0,-.261799,.018,-.011,.008,0,-.028,.115)],
 'Roll':[(0,0,0,0,0,0,0),
 (4,0,-.015,.018,-.113,0,-.071, .13,.03,.01,.06,.1,.06),
 (8,.025,-.078,.038,-.616,0,-.247, .65,.157,.061,.41,.31,.44),
 (13,.056,-.104,.018,-1.88,0,-.379, .97,.58,.81,.78,.72,.97),
 (18,.073,-.138,0,-3.26,0,-.43, 1,.97,1,1,1,1),
 (23,.058,-.089,-.016,-4.61,0,-.36, 1,.76,.91,.83,.72,.97),
 (28,.022,-.052,-.018,-5.68,0,-.136, .71,.64,.24,.38,.16,.27),
 (33,.006,.016,0,-6.24,0,-.027, .123,.07,.03,.01,0,0),
 (36,0,0,0,-math.tau,0,0)],
 'Spring':[(0,0,0,0,0,0,0),(4,0,-.041,.01,-.018,0,.004, .006,.016,.006,-.016,.01,.018),
 (7,0,-.079,.021,-.032,0,.012,.009,.023,.017,-.054,.015,.036)],
 'Landing':[(0,0,0,0,0,0,0),
 (3,0,-.113,.013,-.041,0,.013,-.004,-.028,.01,-.065,0,-.012),
 (5,.002,-.147,.023,-.064,0,.015,-.009,-.056,.034,-.128,.022,-.024),
 (10,.005,-.059,.014,-.021,0,.004,.005,-.024,.009,-.011,-.005,-.012),
 (15,.002,.012,0,.008,0,-.002,.003,.007,-.008,.034,0,.003),
 (21,0,-.003,0,-.002,0,0,0,-.003,0,-.004,0,0),(26,0,0,0,0,0,0)],
 'Sprint':[(0,0,0,0,0,0,0),(5,0,0,0,0,0,0,.009,-.011,.005,-.023,.072,.031),
 (10,0,0,0,0,0,0,.031,-.032,.022,-.09,.209,.12),
 (16,0,0,0,0,0,0,.045,-.021,.021,-.064,.263,.153)],
 'Cover':[(0,0,0,0,0,0,0),(4,0,0,0,0,0,0,.021,-.006,.018,.043,.045,-.108),
 (9,0,0,0,0,0,0,.045,-.021,.073,.178,.342,-.414),
 (15,0,0,0,0,0,0,.078,-.032,.115,.311,.672,-.738)],
 'Idle':[(0,0,0,0,0,0,0),(42,.001,.006,0,.0016,0,.001,.002,.004,0,.005,-.004,-.001),
 (75,.001,.004,0,.001,0,0,.001,.002,0,.003,.001,0),
 (136,-.001,-.005,0,-.0012,0,-.001,-.002,-.004,0,-.004,.003,.001),
 (180,0,0,0,0,0,0)],
 # Hips, spine direction, foot, forearm, knee and elbow guides.
 'Prone':[(0,0,.981,0,0,0,0,.182,.13,.12,.19,1.23,-.39,.13,-.06,-1,.56,-1,.17),
 (8,.008,.745,.047,-.15,0,.025,.185,.124,.198,.199,.78,-.49,.23,-.18,-1,.62,-1,.33),
 (17,.01,.417,.212,-.72,0,.061,.238,.118,.693,.226,.21,-.49,.91,-.11,-.29,.72,-1,.5),
 (25,0,.226,.318,-1.22,0,.03,.206,.145,1.106,.212,.186,-.455,1,-.21,.05,.82,-1,.32),
 (30,0,.213,.349,-1.296,0,0,.213,.149,1.214,.198,.181,-.411,1,-.18,.02,.86,-1,.28)],
 'Crawl':[(0,0,0,0,0,0,0),(14,.028,.021,-.031,0,.061,.031,.102,.024,-.145,0,.019,-.07),
 (30,0,0,0,0,0,0),(45,-.028,.021,.035,0,-.061,-.031,-.013,.003,.041,0,.004,.047),
 (60,0,0,0,0,0,0)],
 # First hand stroke plus elbow position and finger opening.
 'Stroke':[(0,.142,-.054,-.516,-1.396,.072,1.14,.353,-.408,-.091,.88,.01,.006),
 (9,.213,-.073,-.549,-1.28,.161,1.412,.391,-.357,-.11,.93,.004,-.011),
 (18,.314,-.124,-.471,-.871,.327,1.617,.418,-.373,-.104,.79,-.011,-.026),
 (29,.335,-.204,-.309,-.627,.45,1.011,.441,-.411,-.041,.534,-.029,-.013),
 (39,.232,-.302,-.225,-.862,.551,.423,.429,-.423,-.02,.279,-.015,.017),
 (48,.218,-.209,-.318,-1.052,.388,.379,.388,-.399,-.042,.432,.001,.029),
 (57,.153,-.107,-.405,-1.249,.121,.784,.359,-.412,-.064,.714,.016,.019),
 (66,.142,-.054,-.516,-1.396,.072,1.14,.353,-.408,-.091,.88,.01,.006)]
}
tracks=[node(k) for k in ('Lens or pelvis','Prop or ankle','Limb guides')]
f=1;clips={};spans={}
for name,keys in takes.items():
 s.timeline_markers.new(name,frame=f)
 spans[name]=(f,f+keys[-1][0])
 for p in keys:
  v=(*p[1:],*([0.]*18))
  for i,c in enumerate(tracks):
   c.location=v[i*6:i*6+3];c.rotation_euler=v[i*6+3:i*6+6]
   if name=='Stroke' and i==0:c.rotation_euler.z*=.22
   for path in ('location','rotation_euler'):c.keyframe_insert(data_path=path,frame=f+p[0])
 f+=keys[-1][0]+9
s.frame_end=f-8
for name,(start,end) in spans.items():
 rows=[]
 for frame in range(start,end+1):
  s.frame_set(frame)
  row=[round(v,6) for c in tracks for v in (*c.location,*c.rotation_euler)]
  rows.append(row if name=='Prone' else row[:12])
 clips[name]=rows
assert max(abs(v[5]) for v in clips['Slide'])<.072
assert abs(clips['Roll'][-1][3]+math.tau)<1.e-5
assert all(math.isfinite(v) for a in clips.values() for row in a for v in row)
print('Baked',sum(map(len,clips.values())),'frames for',list(clips),flush=True)
intro='// Rebuilt from tools/blender/Stride.py at 60 Hz. The director channels are camera-relative metres and radians.\n'
src.write_text(intro+'const strideArt='+json.dumps(clips,separators=(',',':'))+'\n',encoding='utf8')
(out/'stride-clips.json').write_text(json.dumps(spans,indent=2))
# Review the actual player glove at the swim keyframes, in the same 65-degree
# vertical lens as the first-person runtime camera. No game textures required.
from mathutils import Quaternion
with bpy.data.libraries.load(str(root/'source_assets/Canopy_Hands.blend')) as (source,target):
 target.objects=[n for n in source.objects if n.startswith(('Canopy | Glove','Canopy | Dorsal','Herringbone |'))]
masters=target.objects
hand=json.loads((root/'Canopy/Source/cache/hand_source.json').read_text())
blends=json.loads((root/'Canopy/Source/cast/handMotion.json').read_text())['weights']
for side in [-1,1]:
 palm=node(('Left' if side<0 else 'Right')+' stroke')
 for original in masters:
  m=original.copy();m.data=original.data.copy();m.modifiers.clear();m.parent=None
  s.collection.objects.link(m)
  if m.name.startswith('Herringbone'):sleeve=m
  else:m.parent=palm
  if m.data.shape_keys:
   glove=m;m.data.shape_keys.animation_data_clear()
   # Restore each isolated finger weight from the game import. The legacy
   # scene can contain prior active controls in the Blender key mix.
   for key,mask in zip(m.data.shape_keys.key_blocks[1:],blends):
    strength={n:w*.001 for n,w in zip(mask[::2],mask[1::2])}
    for i,n in enumerate(hand['ids']):
     key.data[i].co=Vector(hand['position'][0][i]).lerp(Vector(hand['position'][3][i]),strength.get(n,0))
 palm.scale=(side*.825,.825,.825)
 palm.rotation_mode=sleeve.rotation_mode='QUATERNION'
 for j in range(67):
  row=clips['Stroke'][(j+(33 if side<0 else 0))%66]
  f=spans['Stroke'][0]+j
  palm.location=(side*row[0],row[1],row[2])
  palm.rotation_quaternion=Quaternion((0,1,0),side*row[4])@Quaternion((1,0,0),row[3])@Quaternion((0,0,1),side*row[5])@Quaternion((0,1,0),side*-1.21)
  elbow=Vector((side*row[6],row[7],row[8]))
  delta=palm.location-elbow
  sleeve.location=palm.location;sleeve.rotation_quaternion=Vector((0,1,0)).rotation_difference(delta.normalized())
  sleeve.scale=(.79,delta.length/.40,.79)
  for o in (palm,sleeve):
   for path in ('location','rotation_quaternion','scale'):o.keyframe_insert(data_path=path,frame=f)
  for key in glove.data.shape_keys.key_blocks[1:]:
   key.value=row[9];key.keyframe_insert(data_path='value',frame=f)
bpy.ops.object.camera_add(location=(0,0,0))
cam=s.camera=bpy.context.object
cam.data.sensor_fit='VERTICAL';cam.data.lens=cam.data.sensor_height*.5/math.tan(math.radians(32.5));cam.data.clip_start=.012
for p,power in [((-.21,.55,.13),8),((.46,.2,-.77),6)]:
 bpy.ops.object.light_add(type='AREA',location=p)
 lamp=bpy.context.object;lamp.data.energy=power;lamp.data.size=.39
 lamp.rotation_euler=(Vector((0,-.16,-.375))-lamp.location).to_track_quat('-Z','Y').to_euler()
s.world=bpy.data.worlds.new('Pool');s.world.color=(.042,.164,.165)
s.render.engine='CYCLES';s.cycles.samples=5;s.cycles.use_denoising=True
s.render.threads_mode='FIXED';s.render.threads=3;s.render.resolution_x=844;s.render.resolution_y=506;s.render.resolution_percentage=100
bpy.context.preferences.filepaths.save_version=0
s.frame_set(spans['Stroke'][0]+17)
s.render.filepath=str(out/'Blender-stroke.png')
bpy.ops.wm.save_as_mainfile(filepath=str(root/'source_assets/Stride.blend'),compress=True)
bpy.ops.render.render(write_still=True)

