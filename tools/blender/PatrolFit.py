"""Render sampled runtime skinned vertices and check high-risk pairs in Blender.
Run after node motion0-qa.cjs. This is a clay fit study, not a second game rig.
"""
from pathlib import Path
import bpy,json,sys
from mathutils import Vector
from mathutils.bvhtree import BVHTree
proj=Path(__file__).resolve().parents[2]
proof=proj/'evidence'/'motion'
poses=json.loads((proj/'Canopy/Source/Checks/pose0.json').read_text())
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene; scene.render.fps=60
def material(label,c):
 m=bpy.data.materials.new(label);m.diffuse_color=(*c,1)
 m.use_nodes=True
 shader=m.node_tree.nodes.get('Principled BSDF')
 shader.inputs['Base Color'].default_value=(*c,1)
 shader.inputs['Roughness'].default_value=.78
 return m
swatches=[(.28,.18,.1),(.09,.10,.08),(.065,.064,.042),(.11,.111,.082),(.119,.113,.073),(.157,.16,.098),
 (.042,.043,.035),(.051,.054,.05),(.151,.161,.101),(.069,.058,.051),(.081,.072,.048),(.057,.043,.035),
 (.048,.044,.043),(.029,.029,.019),(.075,.082,.048)]
mats=[material(n,c) for n,c in zip(poses[0]['names'],swatches)]
results=[]
for phase,pose in enumerate(poses):
 points=[(x,-z,y) for x,y,z in pose['pos']]
 faces=pose['idx']
 g=bpy.data.meshes.new('Patrol | %d'%phase)
 g.from_pydata(points,[],faces);g.update()
 ob=bpy.data.objects.new('Stance '+str(phase*.5),g)
 scene.collection.objects.link(ob); ob.location.x=(phase-1)*1.02
 for m in mats:g.materials.append(m)
 for p,idx in zip(g.polygons,pose['slot']):p.material_index=idx;p.use_smooth=True
 def tree(group):
  return BVHTree.FromPolygons(points,[f for i,f in zip(pose['slot'],faces) if i in group],all_triangles=True)
 head=tree([0,1,6,7]);hands=tree([9]);kit=tree([14]);legs=tree([8,2]);elbows=tree([10])
 checks={'hands-head':(hands,head),'hands-kit':(hands,kit),'elbows-head':(elbows,head),'elbows-legs':(elbows,legs),'knees-head':(legs,head),'elbows-kit':(elbows,kit),'hands-legs':(hands,legs)}
 results.append({pair:len(a.overlap(b)) for pair,(a,b) in checks.items()})
print(results)
(proof/'fit.json').write_text(json.dumps(results,indent=2))
def aim(o):o.rotation_euler=(Vector((0,0,.9))-o.location).to_track_quat('-Z','Y').to_euler()
for pos,power in (((2.4,-3.2,4.5),260),((-1.5,-1.9,2.6),95),((-1.,1.1,3.6),220)):
 bpy.ops.object.light_add(type='AREA',location=pos);lamp=bpy.context.object
 lamp.data.energy=power;lamp.data.size=3.;aim(lamp)
scene.world=bpy.data.worlds.new('Neutral');scene.world.color=(.20,.23,.24)
bpy.ops.object.camera_add(location=(2.75,-5.6,1.73))
cam=scene.camera=bpy.context.object;cam.data.type='ORTHO';cam.data.ortho_scale=3.06;aim(cam)
scene.render.engine='CYCLES';scene.cycles.samples=5;scene.cycles.use_denoising=True
scene.render.threads_mode='FIXED';scene.render.threads=3;scene.render.resolution_x=960;scene.render.resolution_y=645
scene.render.resolution_percentage=100;scene.render.filepath=str(proof/'Blender-patrol.png')
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(proj/'source_assets'/'PatrolFit.blend'),compress=True)
bpy.ops.render.render(write_still=True)
