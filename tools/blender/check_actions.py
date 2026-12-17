"""Inspect editable rigs, sample poses in quarter-frame increments and optionally
rehearse a 60 Hz export to Checks/ without replacing any game asset."""
from pathlib import Path
import bpy, sys, json, math
import numpy as np
root=Path(__file__).resolve().parents[2]
src=root/'Canopy'/'Source'
checks=src/'Checks'/'actions'
checks.mkdir(exist_ok=True,parents=True)
result={}
for who in ['bear','villager']:
    bpy.ops.wm.open_mainfile(filepath=str(src/'assets'/(who+'.blend')),load_ui=False)
    scene=bpy.context.scene
    if scene.render.fps/scene.render.fps_base!=60:raise ValueError('Expected 60 Hz timeline')
    rig,=[o for o in scene.objects if o.type=='ARMATURE']
    assert np.allclose(rig.scale[:],1) and np.allclose(rig.rotation_euler[:],0)
    bones=[b for b in rig.pose.bones if b.bone.use_deform]
    meshes=[m for m in scene.objects if m.type=='MESH' and m.find_armature()==rig]
    assert bones and meshes
    vertex_only=[m.name for m in meshes if not m.data.uv_layers]
    # These inherited detail pass meshes have color data instead of a UV texture.
    if vertex_only:
        assert who=='bear' and set(vertex_only)<={'BearCoat','BearClaws','BearWhiskers'},vertex_only
        print('Legacy untextured detail layers',vertex_only)
    for m in meshes:
        if any(n.type=='TEX_IMAGE' for mat in m.data.materials if mat.node_tree for n in mat.node_tree.nodes):
            assert m.data.uv_layers,m.name
    clips={}
    original=rig.animation_data.action
    for a in bpy.data.actions:
        rig.animation_data.action=a
        begin,end=map(int,a.frame_range)
        assert end>begin
        biggest=0.;last=None
        for j in range(4*begin,4*end+1):
            scene.frame_set(j//4,subframe=(j%4)/4)
            coords=np.asarray([p.head[:] for p in bones])
            assert np.isfinite(coords).all()
            if last is not None:
                biggest=max(biggest,float(np.linalg.norm(coords-last,axis=1).max()))
            last=coords
        clips[a.name]={'frames':[begin,end],'samples':4*(end-begin)+1,'maxJointStepMetres':biggest}
    rig.animation_data.action=original;scene.frame_set(0)
    result[who]={'legacyVertexOnly':vertex_only,'rig':rig.name,'bones':[p.name for p in bones],'meshCount':len(meshes),'actions':clips,'fps':60}
    print(who,rig.name,len(bones),len(meshes),sum(a['samples'] for a in clips.values()),'samples',flush=True)
    if '--export' in sys.argv:
        dest=checks/(who+'.glb')
        bpy.ops.export_scene.gltf(filepath=str(dest),export_format='GLB',export_yup=True,
          export_animations=True,export_animation_mode='ACTIONS',export_extras=True,export_frame_range=False,
          export_frame_step=1,export_force_sampling=True,export_optimize_animation_size=False,export_skins=True,
          export_def_bones=True,export_materials='EXPORT',export_vertex_color='ACTIVE')
        raw=dest.read_bytes()
        doc=json.loads(raw[20:20+int.from_bytes(raw[12:16],'little')])
        assert {a['name'] for a in doc['animations']}==set(clips)
        for a in doc['animations']:
            accessors=[doc['accessors'][t['input']] for t in a['samplers']]
            assert max(e['count'] for e in accessors)==clips[a['name']]['frames'][1]+1
        result[who]['rehearsalGLB']=len(raw)
(root/'evidence'/'rigs.json').write_text(json.dumps(result,indent=2))
print('Validated',len(result),'rigs')
