"""Editable 60 fps Pacific understory blade bend. Runtime applies per-root phase."""
import bpy, json, math, re
from pathlib import Path
root=Path(__file__).resolve().parents[2]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.fps=60
sc.frame_start=1;sc.frame_end=241
verts=[];faces=[]
for i in range(9):
 t=i/8;w=.008*(1-t**1.54)
 for side in [-1,0,1]:
  verts.append((side*w+.06*t*t,.005*math.sin(t*2.9)-.0017*abs(side),.37*t-.056*t**3))
 if i:
  for j in [0,1]:
   k=i*3+j;faces.append((k-3,k-2,k+1,k))
mesh=bpy.data.meshes.new('Folded leaf')
mesh.from_pydata(verts,[],faces)
leaf=bpy.data.objects.new('Grass • wind test',mesh)
sc.collection.objects.link(leaf)
m=bpy.data.materials.new('Jade');m.diffuse_color=(.09,.25,.041,1);leaf.data.materials.append(m)
leaf.shape_key_add(name='Basis')
controls=[]
for axis,amp,label in [(0,.083,'Lateral gust'),(1,.038,'Downwind torsion')]:
 key=leaf.shape_key_add(name=label);controls.append(key)
 key.slider_min=-1
 for i,p in enumerate(verts):
  t=(i//3)/8
  key.data[i].co[axis]+=amp*t*t
for f,u,v in [(0,.06,-.07),(14,.32,.23),(29,.09,.57),(42,-.17,.26),(57,.02,-.23),(69,-.18,-.08),(86,-.04,.16),(103,.58,.45),(117,.9,.04),(126,.67,-.21),(140,.78,-.08),(167,.15,.39),(182,.32,.17),(198,-.22,-.63),(219,-.31,-.25),(230,.03,-.14),(240,.06,-.07)]:
 for k,x in zip(controls,[u,v]):
  k.value=x;k.keyframe_insert(data_path='value',frame=f+1)
for frame,label in [(1,'Rest'),(44,'Recoil'),(118,'Gust'),(199,'Return')]:sc.timeline_markers.new(label,frame=frame)
data=[]
for i in range(240):
 sc.frame_set(i+1)
 data.extend([round(k.value,4) for k in controls])
sc.frame_set(118)
bpy.ops.wm.save_as_mainfile(filepath=str(root/'source_assets/TropicalBlade.blend'),compress=True)
out=root/'Canopy/Source/src/meadow.js'
line='const tropicalBend='+json.dumps(data,separators=(',',':'))
s=out.read_text(encoding='utf-8-sig') if out.exists() else ''
out.write_text(re.sub(r'const tropicalBend=.*',line,s) if 'const tropicalBend=' in s else line+'\n'+s,encoding='utf-8')

