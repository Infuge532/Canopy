"""Canopy 2.0 phase 0. Bake an editable 60Hz low-vault trajectory.
Run from any directory with Source/cache/blender/python.exe. --export uses
the existing .blend. --render also writes three Cycles poses and a preview.
The original project's shared jump donor is the Blender preview performer.
The game retargets that same action to its suit in cast.js. World collision,
procedural hand contact and the receiving player's phase remain live.
"""
from pathlib import Path
import sys,gzip,json,base64,bpy,math,os
from mathutils import Vector
root=Path(__file__).resolve().parents[2]
src=root/'Canopy'/'Source'
out=root/'source_assets'/'LowVault.blend'
evidence=root/'evidence'/'world'
evidence.mkdir(parents=True,exist_ok=True)
out.parent.mkdir(parents=True,exist_ok=True)
frames=44
def material(name,c):
 m=bpy.data.materials.new(name)
 m.diffuse_color=(*c,1);m.use_nodes=True
 m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(*c,1)
 return m
def look(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
if '--export' in sys.argv:
 bpy.ops.wm.open_mainfile(filepath=str(out),load_ui=False)
else:
 bpy.ops.wm.read_factory_settings(use_empty=True)
 scene=bpy.context.scene;scene.render.fps=60;scene.render.fps_base=1
 donor=src/'cache'/'vault-performer.glb'
 donor.write_bytes(base64.b64decode(json.loads(gzip.decompress((src/'packed/DATA.json.gz').read_bytes()))['rig']))
 bpy.ops.import_scene.gltf(filepath=str(donor))
 rig=next(o for o in scene.objects if o.type=='ARMATURE')
 rig.animation_data_clear()
 rig.animation_data_create()
 rig.animation_data.action=bpy.data.actions['jump_loop']
 for obj in list(scene.objects):
  if obj.type=='MESH' and obj.parent!=rig:bpy.data.objects.remove(obj,do_unlink=True)
 for a in list(bpy.data.actions):
  if a.name!='jump_loop':bpy.data.actions.remove(a,do_unlink=True)
 def handle(name):
  e=bpy.data.objects.new(name,None);scene.collection.objects.link(e)
  e.empty_display_type='CIRCLE';e.empty_display_size=.18
  return e
 path=handle('VaultPath')
 path['Description']='Travel along -Y, physical rise on Z, tuck in scale Z'
 path['Reference reach']=1.68
 path['Reference rise']=.67
 rootactor=rig
 while rootactor.parent:rootactor=rootactor.parent
 rootactor.parent=path
 # The first contacts precede the crest. Rise before entering the obstacle,
 # then uncoil once the whole footprint has cleared it.
 for f,u,v,t in [(0,0,0,0),(3,.017,.038,.19),(6,.044,.29,.54),(9,.068,.72,.86),
    (12,.089,1,.98),(16,.185,1.048,1),(22,.496,1.071,.985),
    (27,.778,1.047,.919),(31,.921,1,.752),(34,.952,.756,.551),
    (38,.979,.268,.31),(41,.992,.055,.16),(44,1,0,0)]:
  path.location=(0,-u*1.68,v*.67)
  path.scale=(1,1,1-.29*t)
  path.keyframe_insert('location',frame=f);path.keyframe_insert('scale',frame=f)
 for f,label in [(0,'Approach'),(9,'Brace'),(12,'Clear'),(22,'Apex'),(29,'Release'),(41,'Recover')]:
  scene.timeline_markers.new(label,frame=f)
 scene.frame_start=0;scene.frame_end=frames
 bpy.ops.mesh.primitive_plane_add(size=45,location=(0,0,-.007))
 bpy.context.object.data.materials.append(material('Slate green',(.097,.136,.132)))
 bpy.ops.mesh.primitive_cylinder_add(vertices=40,radius=.292,depth=2.16,location=(0,-.84,.29),rotation=(0,math.pi/2,0))
 o=bpy.context.object;o.name='Clearance reference | 58cm'
 bark=material('Bark',(.16,.085,.047));o.data.materials.append(bark)
 nodes=bark.node_tree.nodes
 noise=nodes.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=18
 bump=nodes.new('ShaderNodeBump');bump.inputs['Distance'].default_value=.035
 bark.node_tree.links.new(noise.outputs['Fac'],bump.inputs['Height'])
 bark.node_tree.links.new(bump.outputs['Normal'],nodes.get('Principled BSDF').inputs['Normal'])
 edge=o.modifiers.new('Rounded end','BEVEL');edge.width=.021;edge.segments=3
 bpy.ops.object.camera_add(location=(4.39,-2.99,2.24))
 scene.camera=bpy.context.object;look(scene.camera,(0,-.84,.985))
 scene.camera.data.lens=41
 for location,power in [((1,-3,4),432),((-3.4,1.2,3),522)]:
  bpy.ops.object.light_add(type='AREA',location=location)
  l=bpy.context.object;l.data.energy=power;l.data.size=3.25
  look(l,(0,-.8,1))
 scene.world=bpy.data.worlds.new('Reference studio')
 scene.world.color=(.19,.204,.218)
 scene.render.engine='CYCLES';scene.cycles.samples=5;scene.cycles.use_denoising=True
 scene.render.resolution_x=720;scene.render.resolution_y=480;scene.render.resolution_percentage=100
 scene.frame_set(22)
 bpy.context.preferences.filepaths.save_version=0
 bpy.ops.wm.save_as_mainfile(filepath=str(out),compress=True)
scene=bpy.context.scene;path=scene.objects['VaultPath']
assert scene.render.fps==60 and scene.frame_end==frames
samples=[]
for f in range(frames+1):
 scene.frame_set(f)
 values=(-path.location.y/path['Reference reach'],path.location.z/path['Reference rise'],(1-path.scale.z)/.29)
 samples.append([round(x,6) for x in values])
assert samples[0]==[0.,0.,0.] and samples[-1]==[1.,0.,0.]
file=src/'src'/'traversal.js'
s=file.read_text(encoding='utf8')
s=s.split('// BEGIN LowVault.blend')[0]+'// BEGIN LowVault.blend\nconst lowVaultSamples='+json.dumps(samples,separators=(',',':'))+'\n// END LowVault.blend\n'+s.split('// END LowVault.blend\n')[-1]
tmp=src/'cache'/'vault.js'
tmp.write_text(s,encoding='utf8')
os.replace(tmp,file)
if '--render' in sys.argv:
 for f in [6,22,39]:
  scene.frame_set(f)
  scene.render.filepath=str(evidence/('blender-vault-%02d.png'%f))
  bpy.ops.render.render(write_still=True)

if '--clip' in sys.argv:
 frames_dir=src/'cache'/'vault-frames';frames_dir.mkdir(parents=True,exist_ok=True)
 scene.render.resolution_percentage=75;scene.cycles.samples=4
 for f in range(0,frames+1,2):
  scene.frame_set(f)
  scene.render.filepath=str(frames_dir/('%02d.png'%f))
  bpy.ops.render.render(write_still=True)
