"""Audit the saved Blender pose data and its 60 Hz game export without drawing."""
import bpy, numpy as np, base64, json, hashlib
from pathlib import Path
root=Path(__file__).resolve().parent
bpy.ops.wm.open_mainfile(filepath=str(root/'assets/Residents.blend'),load_ui=False)
scene=bpy.context.scene
pack=json.loads((root/'cast/Residents.json').read_text())
assert scene.render.fps==pack['fps']==60 and scene.render.fps_base==1
assert not scene.camera and scene.frame_start==0 and scene.frame_end==1109
assert len([o for o in scene.objects if o.type=='ARMATURE'])==10
assert all(t.packed_file for t in bpy.data.images)
channels=pack['channels']
report={'fps':60,'images':len(bpy.data.images),'actors':[],'frames':0,'channelSamples':0}
tracks={};appearance={};sources=set();measure=[];peak=0.
for who in pack['cast']:
    name=who['name'];r=bpy.data.objects[name]
    assert r['character']==name and r.animation_data.action.name=='Idle · '+name
    m={o['part']:o for o in r.children}
    appearance[name]=m
    face=m['Resident'].data
    assert face.shape_keys.key_blocks['Face'+name].value==1
    assert sum(k.value for k in face.shape_keys.key_blocks if k.name.startswith('Face'))==1
    assert face.uv_layers['Portrait'].active_render
    for o in m.values():assert any(mod.type=='ARMATURE' and mod.object==r for mod in o.modifiers)
    tex=bpy.data.images[name+' · complexion']
    assert tuple(tex.size)==(2048,2048)
    pigment=hashlib.sha256(tex.packed_file.data).hexdigest()
    assert pigment not in sources
    sources.add(pigment)
    item={'name':name,'layers':len(m),'meshVertices':sum(len(o.data.vertices) for o in m.values()),
          'home':r['home'],'pigment':pigment,'iris':m['Iris'].data.materials[0]['iris_srgb']}
    for take,n in [('Idle',1111),('Greet',133)]:
        a=bpy.data.actions[take+' · '+name]
        fs={f.data_path:f for f in a.layers[0].strips[0].channelbags[0].fcurves}
        val=np.frombuffer(base64.b64decode(who[take]),dtype='<u2').reshape(n,len(channels))/65535
        for i,k in enumerate(channels):
            f=fs['["'+k+'"]']
            assert len(f.keyframe_points)==n
            actual=np.array([f.evaluate(frame) for frame in range(n)])
            assert abs(actual-val[:,i]).max()<.000008,(name,take,k)
        if take=='Idle':assert np.all(val[-1]==val[0])
        blink=val[:,channels.index('Blink')]
        assert np.ptp(blink)>.99 and ((blink>0)&(blink<1)).sum()>=6
        item[take]={'frames':n,'fullClosures':int(((blink[:-1]<.99)&(blink[1:]>=.99)).sum()),
                    'partialLidSamples':int(((blink>0)&(blink<1)).sum())}
        report['frames']+=n;report['channelSamples']+=val.size
        tracks[name,take]=val
    report['actors'].append(item)
assert len({a['iris'] for a in report['actors']})==10
for take,n in [('Idle',1111),('Greet',133)]:
    for name in appearance:bpy.data.objects[name].animation_data.action=bpy.data.actions[take+' · '+name]
    for frame in range(n):
        scene.frame_set(frame)
        xs=[]
        for name,parts in appearance.items():
            actor=bpy.data.objects[name];v=tracks[name,take][frame]
            head=actor.matrix_world@actor.pose.bones['Head'].head
            xs.append(head.x)
            assert 1.32<head.z<1.71,(name,frame,head.z)
            for part,k in [('Resident','Blink'),('Lashes','Blink'),('Fingernails','PalmR'),('Mouth','Jaw'),('Iris','LookEast'),('BrowFibers','BrowLiftL'),('CloseDetail','BrowLiftR')]:
                value=parts[part].data.shape_keys.key_blocks[k].value
                # Blender can skip driver writes at tiny changes around zero.
                # Allow under two micrometres at the 13.9 mm mouth opening.
                peak=max(peak,abs(value-v[channels.index(k)]))
                assert abs(value-v[channels.index(k)])<.00014,(name,take,frame,part,k,value,v[channels.index(k)])
        measure.append(float(np.diff(xs).min()))
assert min(measure)>.71
report['maximumDriverError']=float(peak)
report['minimumHeadSpacing']=min(measure)
dest=root/'Checks'/'cast-audit-220.json'
dest.parent.mkdir(exist_ok=True)
dest.write_text(json.dumps(report,indent=2)+'\n')
print('Verified',len(sources),'individual Blender rigs,',report['frames'],'frames and',report['channelSamples'],'exported channel samples')
