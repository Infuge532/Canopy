"""Rebake the split bamboo door at 60 Hz, updating the motion table in cage.js."""
import bpy, math, json, re
from pathlib import Path
root=Path(__file__).resolve().parents[2]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.fps=60
scene.frame_start=1;scene.frame_end=1021
def control(name,p):
 o=bpy.data.objects.new(name,None);scene.collection.objects.link(o);o.location=p;o.empty_display_size=.1
 return o
door=control("Hinge",(-.51,0,0))
rope=control("Severed bindings",(.45,-.065,1.05))
def post(p,r,h,parent):
 bpy.ops.mesh.primitive_cylinder_add(vertices=12,radius=r,depth=h,location=p)
 o=bpy.context.object;o.parent=parent;return o
for j in range(7):post((.06+j*.15,0,1.07),.039,2.09,door)
for j in [.15,1.05,2]:
 o=post((.51,.05,j),.033,1.01,door);o.rotation_euler[1]=math.pi/2
for j in range(5):post((0,0,.024*j-.048),.01,.021,rope)
for sec,rot in [(0,0),(6,0),(10,-.22),(13,.1),(14.38,-.48),(14.51,1.33),(14.73,.22),(15,0),(15.26,-8),(15.89,-73),(16.38,-99),(16.72,-94),(17,-96)]:
 door.rotation_euler[2]=math.radians(rot);door.keyframe_insert(data_path='rotation_euler',frame=1+round(sec*60))
for sec,y,d,rot in [(0,0,0,0),(14.49,0,0,0),(14.57,-.01,.024,.27),(14.74,-.12,.048,.88),(14.98,-.35,.075,1.51),(15.12,-.304,.083,1.31),(15.31,-.34,.084,1.5),(15.7,-.335,.082,1.43),(17,-.335,.082,1.43)]:
 rope.location=(.45,-.065-d,1.05+y);rope.rotation_euler[1]=rot
 for p in ['location','rotation_euler']:rope.keyframe_insert(data_path=p,frame=1+round(sec*60))
for sec,label in [(6,'Contact'),(14.5,'Split'),(15,'Open'),(16.38,'Stop'),(17,'Clear')]:scene.timeline_markers.new(label,frame=1+round(sec*60))
track=[]
for frame in range(361,1022):
 scene.frame_set(frame)
 track.append([round(x,5) for x in [door.rotation_euler[2],rope.location.z-1.05,-rope.location.y-.065,rope.rotation_euler[1]]])
scene.frame_set(361)
bpy.ops.wm.save_as_mainfile(filepath=str(root/'source_assets/BambooGate.blend'),compress=True)
out=root/'Canopy/Source/src/cage.js'
data='const gateTake='+json.dumps(track,separators=(',',':'))
script=out.read_text(encoding='utf-8-sig') if out.exists() else ''
out.write_text(re.sub(r'const gateTake=.*',data,script) if 'const gateTake=' in script else data+'\n'+script,encoding='utf-8')

