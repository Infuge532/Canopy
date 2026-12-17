"""Hand controls for the shared skinned field body. 60 Hz, metres, forward = Blender +Y."""
import bpy,json
from pathlib import Path
root=Path(__file__).resolve().parents[2]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.fps=60
sc.frame_start=1;sc.frame_end=121
tracks={}
def hands(name,poses):
 obj=bpy.data.objects.new(name,None)
 sc.collection.objects.link(obj)
 obj.empty_display_type='CUBE'
 obj.empty_display_size=.05
 for f,x,y,z in poses:
  obj.location=x,-z,y;obj.keyframe_insert(data_path='location',frame=1+f)
 tracks[name]=obj
hands('Stand',[(0,.262,.905,-.113),(30,.27,.899,-.096),(64,.272,.907,-.086),(89,.269,.91,-.109),(120,.262,.905,-.113)])
hands('Stride',[(0,.255,1.061,-.35),(9,.284,.942,-.206),(15,.286,.91,-.016),(23,.269,.92,.188),(30,.246,.947,.233),(40,.262,.906,.089),(47,.27,.917,-.11),(54,.255,1.01,-.289),(60,.255,1.061,-.35)])
hands('Brace',[(0,.084,1.18,-.243),(43,.091,1.194,-.24),(77,.079,1.19,-.245),(120,.084,1.18,-.243)])
hands('Signal',[(0,.262,.905,-.113),(11,.36,1.19,-.231),(27,.237,1.45,-.521),(51,.229,1.434,-.542),(75,.247,1.42,-.518),(99,.312,1.135,-.302),(120,.262,.905,-.113)])
hands('Reach',[(0,.262,.905,-.113),(18,.278,1.11,-.325),(32,.197,1.29,-.521),(47,.143,1.31,-.529),(79,.134,1.305,-.51),(102,.242,1.17,-.332),(120,.262,.905,-.113)])
data={k:[] for k in tracks}
for f in range(1,122):
 sc.frame_set(f)
 for k,obj in tracks.items():
  p=obj.location
  data[k].append([round(v,5) for v in [p.x,p.z,-p.y]])
sc.frame_set(1)
bpy.ops.wm.save_as_mainfile(filepath=str(root/'source_assets/Companion.blend'),compress=True)
(root/'Canopy/Source/src/companionArt.js').write_text('const companionArt='+json.dumps(data,separators=(',',':'))+'\n')
