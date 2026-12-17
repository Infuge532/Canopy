"""Create the editable ten-person cast out of the master Canopy armature.
Only the smaller shared GLB goes into the game. No cameras or render jobs.
Run from the Source directory with Blender's bpy module, after the master bake.
"""
from pathlib import Path
import ast, re, math, json, os
import numpy as np
import bpy
from mathutils import Quaternion, Vector
base=Path(__file__).resolve().parent
assets=base/'assets'
bpy.ops.wm.open_mainfile(filepath=str(assets/'villager.blend'),load_ui=False)
bpy.context.preferences.filepaths.file_preview_type='NONE'
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
scene.name='CANOPY   /   Village residents'
scene.frame_start=0
scene.frame_end=1109
scene.frame_set(0)
assert scene.render.fps==60
script=(base/'src/villagers.js').read_text(encoding='utf-8-sig')
def table(name):
    return ast.literal_eval(script.split('const '+name+'=',1)[1].split('\n]',1)[0]+']')
wardrobe=table('residentWardrobe')
profiles=table('residentPortraits')
arches=ast.literal_eval(script.split('const residentArch=',1)[1].split('const residentIris=',1)[0].strip())
irises=ast.literal_eval(script.split('const residentIris=',1)[1].splitlines()[0])
sizes=ast.literal_eval(re.search(r'let size=(\[[^\]]+\])\[id\]',script).group(1))
names=[row[0] for row in wardrobe]
assert [r['name'] for r in json.loads((assets/'source-art/Portraits/index.json').read_text())]==names
basis=bpy.data.objects['VillageRig']
library={o.name:o for o in bpy.data.objects if o.type=='MESH'}
def srgb(value):
    c=np.array([(value>>n&255)/255 for n in [16,8,0]])
    return np.where(c>.04045,((c+.055)/1.055)**2.4,c/12.92)
def ease(f):
    f=np.clip(f,0.,1.)
    return f*f*(3-2*f)
def mult(tree,bs,pigment):
    color=bs.inputs['Base Color']
    node=tree.nodes.new('ShaderNodeMixRGB')
    node.blend_type='MULTIPLY'
    node.inputs[0].default_value=1
    node.location=(-213,350)
    if color.is_linked:tree.links.new(color.links[0].from_socket,node.inputs[1])
    else:node.inputs[1].default_value=color.default_value
    if isinstance(pigment,bpy.types.NodeSocket):tree.links.new(pigment,node.inputs[2])
    else:node.inputs[2].default_value=(*pigment,1)
    tree.links.new(node.outputs[0],color)
def colors(m,attr,tints):
    layer=m.color_attributes.get(attr) or m.color_attributes.new(name=attr,type='FLOAT_COLOR',domain='POINT')
    data=np.column_stack([tints,np.ones(len(tints))])
    layer.data.foreach_set('color',data.astype('f').ravel())
def style(o,tag,idx):
    name,skin,top,denim,hair,coat=wardrobe[idx]
    m=o.data;num=len(m.vertices)
    mat=m.materials[0].copy()
    mat.name=name+' · '+tag
    m.materials[0]=mat
    tree=mat.node_tree
    bs=tree.nodes.get('Principled BSDF')
    def attribute(label):
        vc=tree.nodes.new('ShaderNodeVertexColor');vc.layer_name=label;vc.location=(-515,530)
        return vc.outputs[0]
    co=np.empty(num*3,dtype='f');m.vertices.foreach_get('co',co)
    x,y,z=co.reshape(-1,3).T
    # The same shoulder taper and face breadth as the exported game.
    if o.get('canopyPortrait'):
        face=ease((z-1.46)/.085)
        chest=ease((z-.74)/.32)*(1-ease((z-1.24)/.24))
        waist=chest*(.086*math.cos(idx*3.45+.6)-(.077 if 'Pony' in coat or 'Wave' in coat else 0))
        sx=1+face*.045*math.sin(idx*3.98)+waist
        sy=1+face*.042*math.cos(idx*2.73)+waist
        scale=np.column_stack((sx,sy,np.ones(num)))
        offset=np.zeros_like(scale)
        if tag in ('BrowFibers','CloseDetail'):
            arch,slope,asym=arches[idx]
            t=np.clip((np.abs(x)-.013)/.047,0,1)
            offset[:,2]=.001*(arch*np.sin(math.pi*t)+slope*(t-.5)+asym*np.sign(x))
            offset[:,1]=-.00032
        # A mesh and its key blocks must receive the same deformation.
        for data in [m.vertices]+([b.data for b in m.shape_keys.key_blocks] if m.shape_keys else []):
            a=np.empty(3*num,dtype='f');data.foreach_get('co',a)
            data.foreach_set('co',(a.reshape(-1,3)*scale+offset).astype('f').ravel())
    if tag=='Resident':
        # Keep the original relief/roughness coordinates on the secondary UV.
        original=m.uv_layers[0]
        n=len(original.data)
        uv=np.empty(n*2,dtype='f');original.data.foreach_get('uv',uv)
        sheet=m.uv_layers.new(name='Portrait')
        uv=uv.reshape(-1,2)*2
        uv[:,1]-=1
        sheet.data.foreach_set('uv',uv.ravel())
        sheet.active_render=True;m.uv_layers.active=sheet
        atlas=tree.nodes.new('ShaderNodeUVMap');atlas.uv_map=original.name
        atlas.location=(-1150,-280)
        for node in tree.nodes:
            if node.type=='NORMAL_MAP':node.uv_map=original.name
            if node.type=='TEX_IMAGE':
                if node.image.name.startswith('Resident.'):albedo=node
                else:tree.links.new(atlas.outputs[0],node.inputs[0])
        tex=bpy.data.images.load(str(assets/'source-art/Portraits'/(name+'.jpg')))
        tex.name=name+' · complexion'
        tex.pack()
        albedo.image=tex
        tree.nodes.active=albedo
        mult(tree,bs,attribute('Ambient'))
        bs.inputs['Subsurface Weight'].default_value=.115
        bs.inputs['Subsurface Radius'].default_value=(1,.48,.31)
        bs.inputs['Subsurface Scale'].default_value=.00113
        mat.diffuse_color=(*srgb(skin),1)
        controls=m.shape_keys.key_blocks
        for j,key in enumerate('ABCD'):controls['Profile'+key].value=profiles[idx][j+1]
        for whom in names:controls['Face'+whom].value=float(name==whom)
    elif tag in ('Cotton','Linen','Stripe'):
        f=ease((z-.907)/.112)[:,None]
        offset,gain={'Cotton':(.13,1.78),'Linen':(.36,4.4),'Stripe':(.6,2.33)}[tag]
        shade=(.58+1.26*srgb(denim))*(1-f)+(offset+gain*srgb(top))*f
        colors(m,'Dye',shade)
        mult(tree,bs,attribute('Dye'))
        mat.diffuse_color=(*srgb(top),1)
    elif tag=='Fingernails':
        mult(tree,bs,srgb(skin)*.54+srgb(0xffeee5)*.46)
    elif tag=='Iris':
        # Pigment follows the moving eye's UVs. Keep the sclera and
        # pupil free of the tint, including around the corneal edge.
        bs.inputs['Roughness'].default_value=.22
        bs.inputs['Coat Weight'].default_value=.27
        bs.inputs['Coat Roughness'].default_value=.081
        uv=tree.nodes.new('ShaderNodeUVMap');uv.uv_map=m.uv_layers[0].name
        uv.location=(-1510,120)
        nearest=tree.nodes.new('ShaderNodeMath');nearest.operation='MINIMUM';nearest.location=(-955,50)
        for j,v in enumerate((.292,.708)):
            radius=tree.nodes.new('ShaderNodeVectorMath');radius.operation='DISTANCE'
            radius.location=(-1250,230-j*220)
            tree.links.new(uv.outputs['UV'],radius.inputs[0]);radius.inputs[1].default_value=(v,v,0.)
            tree.links.new(radius.outputs['Value'],nearest.inputs[j])
        ring=tree.nodes.new('ShaderNodeValToRGB');ring.location=(-720,30)
        ramp=ring.color_ramp;ramp.interpolation='EASE'
        ramp.elements[0].position=.031;ramp.elements[0].color=(1,1,1,1)
        ramp.elements[1].position=.118;ramp.elements[1].color=(1,1,1,1)
        dye=srgb(irises[idx])/srgb(0x69442e)
        for pos,strength in ((.043,1.0),(.086,1.0),(.104,.54)):
            stop=ramp.elements.new(pos);stop.color=(*(dye*strength),1.)
        tree.links.new(nearest.outputs[0],ring.inputs[0])
        mult(tree,bs,ring.outputs[0])
        mat['iris_srgb']='#%06x'%irises[idx]
    elif tag=='CloseDetail':
        mult(tree,bs,(2 if idx in (4,9) else 1)*np.full(3,.74)+srgb(hair)*.26)
    elif tag=='BrowFibers':
        mult(tree,bs,(2.3 if idx in (4,9) else 1.12)*np.full(3,.79)+srgb(hair)*.21)
    elif tag.endswith('Fiber'):
        mult(tree,bs,srgb(hair)*1.15/np.array(o.get('fiberDye',[1,1,1])))
        mat.diffuse_color=(*srgb(hair),1)
    elif tag in ('Pony','Crop','Twist','Wave'):
        crown=ease((z-1.57)/.182)
        strand=.54*np.sin(187*x-68*y+23*z+idx)+.46*np.sin(390*x+39*z-72*y)
        pig=.766+.26*crown+.117*strand
        cast=np.array([2.2,2.05,1.85]) if idx in (4,9) else srgb(0xb38c73 if tag=='Wave' else 0xb59a87 if tag=='Pony' else 0xe6d5c7)
        colors(m,'Strand',np.column_stack([pig,pig*(1-.036*strand),pig*(1-.064*strand)])*cast)
        mult(tree,bs,attribute('Strand'))
        mat.diffuse_color=(*srgb(hair),1)
    elif tag=='Shoes':
        mult(tree,bs,srgb(0x574339 if idx%2 else 0x7c664d))
    if m.shape_keys:
        keys=m.shape_keys
        keys.name=name+' · '+tag
        if keys.animation_data:
            for fc in keys.animation_data.drivers:
                for var in fc.driver.variables:
                    for t in var.targets:
                        if t.id==basis:t.id=o.parent
    m.update()
for o in list(bpy.context.selected_objects):o.select_set(False)
families=[]
for i,label in enumerate(['Mango Crossing','Orchid Flats']):
    family=bpy.data.collections.new(label)
    scene.collection.children.link(family);families.append(family)
import runpy
performance=runpy.run_path(str(base/'resident-performance.py'))
actors=[]
for i,(name,skin,top,denim,hair,items) in enumerate(wardrobe):
    col=bpy.data.collections.new(f'{i+1:02}  ·  {name}')
    families[i//5].children.link(col)
    r=basis.copy();r.data=basis.data.copy()
    col.objects.link(r);r.name=name;r.data.name=name+' · skeleton'
    r.location=((i-4.5)*1.095+(-.19 if i<5 else .19),0,0)
    r.scale=(sizes[i]*(.977+.054*math.sin(i*8.9)),sizes[i],sizes[i])
    r.data.display_type='STICK'
    r['character']=name;r['home']=families[i//5].name
    assert all(type(r[k])==float for k in performance['channels'])
    performance['actions'](r,i,name)
    actors.append(r)
    chosen=['Resident','Iris','CloseDetail','BrowFibers','Lashes','Mouth','Shoes','Fingernails']+items.split()
    chosen.append(chosen[8]+'Fiber')
    for tag in chosen:
        donor=library[tag]
        o=donor.copy();o.data=donor.data.copy()
        o.name=name+' · '+tag;o.data.name=o.name
        col.objects.link(o);o.parent=r
        o.hide_set(False);o.hide_viewport=False;o.hide_render=False
        o['part']=tag
        for md in o.modifiers:
            if md.type=='ARMATURE':md.object=r
        style(o,tag,i)
    print(name,len(chosen),'layers')
for o in list(library.values())+[basis]:bpy.data.objects.remove(o,do_unlink=True)
# Keep the performance library editable but remove orphaned donor geometry.
for a in bpy.data.actions:a.use_fake_user=True
bpy.data.orphans_purge(do_recursive=True)
scene.frame_set(0)
for r in actors:
    parts={o['part']:o for o in r.children}
    assert len(parts['Resident'].data.shape_keys.key_blocks)>=28
    assert 'Fingernails' in parts and 'Mouth' in parts
    for o in r.children:
        if o.data.shape_keys and o.data.shape_keys.animation_data:
            for fc in o.data.shape_keys.animation_data.drivers:
                assert all(t.id==r for v in fc.driver.variables for t in v.targets)
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type!='VIEW_3D':continue
        s=area.spaces.active
        s.overlay.show_overlays=False
        s.shading.type='SOLID';s.shading.color_type='TEXTURE'
        s.region_3d.view_distance=10.75
        s.region_3d.view_location=(0,0,.88)
        s.region_3d.view_rotation=Quaternion((1,0,0),math.pi/2)
        s.region_3d.view_perspective='ORTHO'
bpy.context.view_layer.objects.active=actors[0]
actors[0].select_set(True)
note=bpy.data.texts.new('Start here')
note.write("""Canopy 2.2   /   Residents

Each collection contains one local resident, including clothes and a private rig.
Play frames 0–1109 at 60 fps. Each person's idle action has its own timing.
Select the armature by name in the Outliner to change actions and facial controls.
Select the Resident mesh in each group to edit identity and expression shape keys.
All texture files are packed. The single-rig game source is villager.blend.
This file is a companion scene for inspecting and editing the ten individual looks.
""")
performance['pack']()
dst=assets/'Residents.blend'
bpy.ops.wm.save_as_mainfile(filepath=str(dst),compress=True)
print('Wrote',dst.name,dst.stat().st_size,'bytes')
