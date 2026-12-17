"""Asset processor for CANOPY's fictional view models, using Blender 5.2.6.
Run from Source with bpy installed. Only surface finish, normals and pivots change.
"""
import bpy,bmesh,math,os
from mathutils import Vector
from pathlib import Path
out=Path('Checks/prototypes').resolve()
out.mkdir(exist_ok=True,parents=True)
palette={'Black':(0x1e2424,.55,.15),'Metal':(0x3b4446,.39,.67),'LightMetal':(0x596465,.36,.68),
         'Grey':(0x444842,.48,.37),'DarkMetal':(0x282e2f,.37,.69),'Glass':(0x254645,.17,.44),
         'Green':(0x666443,.62,.17),'Wood':(0x4b443a,.51,.25)}
for label,name in [('pistol','pistol-6'),('smg','submachinegun-5'),('sniper','sniperrifle-3')]:
 bpy.ops.wm.read_factory_settings(use_empty=True)
 bpy.ops.import_scene.gltf(filepath=str(Path('assets/source-art')/(name+'.glb')))
 objects=[o for o in bpy.context.scene.objects if o.type=='MESH']
 pts=[o.matrix_world@v.co for o in objects for v in o.data.vertices]
 base=Vector([(max(v[i] for v in pts)+min(v[i] for v in pts))/2 for i in range(3)])
 width=max(v.x for v in pts)-min(v.x for v in pts)
 for o in objects:
  m=o.data
  for v in m.vertices:v.co=(o.matrix_world@v.co-base)/width
  o.parent=None;o.matrix_world.identity()
  o.matrix_world=o.matrix_world.Identity(4)
  bm=bmesh.new();bm.from_mesh(m)
  bmesh.ops.remove_doubles(bm,verts=bm.verts[:],dist=.000025)
  bmesh.ops.dissolve_limit(bm,angle_limit=.012,verts=bm.verts[:],edges=bm.edges[:],delimit={'NORMAL'})
  bm.to_mesh(m);bm.free()
  mat=bpy.data.materials.new(o.name+' Satin')
  col,rough,metal=palette.get(o.name,(0x404243,.67,.3))
  mat.use_nodes=True
  bs=mat.node_tree.nodes.get('Principled BSDF')
  bs.inputs['Base Color'].default_value=tuple(((col>>s&255)/255)**2.2 for s in [16,8,0])+(1.,)
  bs.inputs['Roughness'].default_value=rough;bs.inputs['Metallic'].default_value=metal
  m.materials.clear();m.materials.append(mat)
  layer=m.uv_layers.active or m.uv_layers.new(name='Grain')
  for face in m.polygons:
   face.use_smooth=True
   k=max(range(3),key=lambda a:abs(face.normal[a]))
   for i in face.loop_indices:
    co=m.vertices[m.loops[i].vertex_index].co
    layer.data[i].uv=(co[(k+1)%3]*2.75,co[(k+2)%3]*2.75)
  bevel=o.modifiers.new('Worn edges','BEVEL')
  bevel.segments=3;bevel.width={'pistol':.0038,'smg':.00195,'sniper':.00123}[label]
  bevel.limit_method='ANGLE';bevel.angle_limit=.43;bevel.harden_normals=True
  normal=o.modifiers.new('Face normals','WEIGHTED_NORMAL');normal.keep_sharp=True
  bpy.context.view_layer.objects.active=o
  for mod in [bevel,normal]:bpy.ops.object.modifier_apply(modifier=mod.name)
  o.select_set(True)
 bpy.ops.export_scene.gltf(filepath=str(out/(label+'.glb')),export_format='GLB',use_selection=True,export_animations=False,export_cameras=False,export_lights=False)
 print('Baked',label,sum(len(o.data.polygons) for o in objects))
