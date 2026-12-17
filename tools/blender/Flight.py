"""Editable 60 Hz flight path, dolly and performance controls. No renders.
Local Blender XYZ is right / forward / up. Engine XYZ is right / up / aft."""
import bpy,json,math
from pathlib import Path
root=Path(__file__).resolve().parents[2]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.fps=60
sc.frame_start=1
sc.frame_end=117*60+1
def marker(label,t): sc.timeline_markers.new(label,frame=1+round(t*60))
for t,n in [(0,'Intercom'),(6,'Dawn'),(16,'Window'),(24,'Cabin'),(34,'Paper map'),(73,'Fold'),(88,'Final approach'),(94.4,'Wheels'),(97,'Tail'),(107,'Open'),(111,'Stand'),(115,'Step down')]:marker(n,t)
handles={}
def key(name,rows,scale=.28):
 ob=bpy.data.objects.new(name,None)
 sc.collection.objects.link(ob)
 ob.empty_display_type='ARROWS'
 ob.empty_display_size=scale
 handles[name]=ob
 for row in rows:
  t,x,y,z,*angles=row
  ob.location=(x,-z,y)
  ob.rotation_euler=(angles[0],-angles[2],angles[1]) if angles else (0,0,0)
  for channel in ('location','rotation_euler'):ob.keyframe_insert(data_path=channel,frame=round(t*60)+1)
 return ob
# The travelling jungle is streamed in a 3D chase shot. The approach remains
# aligned with the strip, with the main gear and tail at different heights.
body=key('Transport',[(0,0,42,216,.02,0,.056),(10,0,36,181,.025,0,-.042),(24,0,31,160,0,0,.023),(40,0,29,157,0,0,-.028),(72,0,25,147,.01,0,.022),(87,0,19,134,-.045,0,-.03),(91,0,9.6,102,-.02,0,.013),(93.6,0,3.74,81,.04,0,.006),(94.42,0,1.77,75,.05,0,0),(94.58,0,1.665,73.8,.052,0,0),(94.94,0,1.855,71,.049,0,.009),(95.37,0,1.72,68,.061,0,-.006),(96.7,0,1.67,60,.0845,0,0),(97.02,0,1.704,58.8,.077,0,.002),(97.33,0,1.67,57.6,.0845,0,0),(103,0,1.67,46,.0845,0,0),(117,0,1.67,46,.0845,0,0)],2.2)
key('Cabin camera',[(0,-28,13,24),(6,-23,7,22),(10,-14,4,13),(13,-6,2,6),(16,-1.74,1.23,1.8),(17.3,-.1,1.32,1.36),(22,0,1.35,1.12),(34,.22,1.33,.36),(50,.42,1.21,.03),(63,.13,1.26,.6),(76,.36,1.31,.15),(85,.08,1.28,.88),(89,0,1.32,1.06),(91,-9,1.23,-5),(94.4,-12,.36,-8),(99,-14,1.3,-7),(104,-8,2,3),(110,-3.8,1.27,5),(113,-3.45,.92,6.5),(117,-4,.8,6.4)])
key('Briefing controls',[(0,0,0,0),(25,0,0,.26),(30,.1,0,.5),(33,.24,.07,.32),(35,1,.89,.01),(36,.94,1,.04),(46,1,1,-.14),(52,.94,1,.14),(60,.85,1,-.28),(65,.96,1,-.33),(71,.9,1,.15),(74,.75,.81,.32),(75,.19,0,.35),(78,0,0,.17),(87,0,0,.3),(91,.03,0,-.21),(94.3,.04,0,0),(94.57,.87,0,-.09),(95.1,.3,0,.04),(95.5,.56,0,0),(96,.09,0,0),(97,.21,0,0),(104,0,0,0)])
key('Cargo hinge',[(0,0,0,0),(105.7,0,0,0),(107.65,1,0,0),(108,.975,0,0),(109,1,0,0)])
key('Aisle exit',[(0,-.91,1.22,.11),(109,-.91,1.22,.11),(110,-.33,1.29,.1),(110.9,0,1.61,.3),(113.9,-.15,1.63,4.38),(114.46,-1.03,1.49,4.55),(115,-1.6,1.28,4.55),(116,-2.91,.54,4.7),(116.4,-3.51,.31,4.9),(117,-4.1,.34,5)])
key('Departure',[(0,0,1.67,46,.0845,0,0),(17,0,1.67,46,.0845,0,0),(23,0,1.78,41,.043,0,.005),(27,0,1.935,34,-.002,0,0),(29,0,3.8,24,.114,0,.01),(33,0,14,0,.176,0,-.018),(40,0,36,-38,.115,0,.046),(50,0,64,-100,.088,0,.034)])
sample={n:[] for n in handles}
for f in range(sc.frame_start,sc.frame_end+1):
 sc.frame_set(f)
 for n,o in handles.items():
  if n=='Departure' and f>3001:continue
  p=o.location;r=o.rotation_euler
  vals=[p.x,p.z,-p.y]
  if n in ('Transport','Departure'):vals+=[r.x,r.z,-r.y]
  sample[n].append([round(v,5) if v else 0 for v in vals])
sc.frame_set(1)
sc.render.fps=60
bpy.ops.wm.save_as_mainfile(filepath=str(root/'source_assets/Flight.blend'),compress=True)
(root/'Canopy/Source/src/flightArt.js').write_text("const flightArt="+json.dumps(sample,separators=(',',':'))+"\n")
print('Flight',len(handles),len(sample['Transport']))
