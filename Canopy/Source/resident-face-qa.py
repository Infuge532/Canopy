"""Blender-only data checks. Reads the existing .blend, poses the skeletal
and facial rig and measures mesh shape and channel motion. Writes nothing.
"""
import bpy, hashlib, math
import numpy as np
from pathlib import Path
path=Path(__file__).resolve().parent/'assets'/'villager.blend'
bpy.ops.wm.open_mainfile(filepath=str(path),load_ui=False)
scene=bpy.context.scene
rig=bpy.data.objects['VillageRig']
keys=bpy.data.objects['Resident'].data.shape_keys.key_blocks
assert scene.render.fps==60 and scene.render.fps_base==1
assert len(rig.data.bones)==16 and len(bpy.data.actions)==10
assert all(i.packed_file for i in bpy.data.images if i.source=='FILE')
identity=[k for k in keys if k.name.startswith(('Face','Profile'))]
assert len(identity)==14 and all(abs(k.value)<1e-6 for k in identity)
def coordinates(block):
    q=np.empty((len(block.data),3),dtype='f')
    block.data.foreach_get('co',q.ravel())
    return q
base=coordinates(keys['Basis'])
fingerprints=set()
for k in identity:
    q=coordinates(k)
    assert np.isfinite(q).all()
    delta=np.linalg.norm(q-base,axis=1)
    assert .001<delta.max()<.025,k.name
    fingerprints.add(hashlib.sha256(q.tobytes()).hexdigest())
assert len(fingerprints)==len(identity)
# Paired vertices on the centre of the closed/open eyelids and the lip seam
# of the supplied hm08 topology. Reassign after intentional retopology.
blink=coordinates(keys['Blink'])
open_gap=base[4456,2]-base[4499,2]
closed_gap=blink[4456,2]-blink[4499,2]
jaw=coordinates(keys['Jaw'])
lip_open=jaw[474,2]-jaw[493,2]
assert .008<open_gap<.012 and -.0015<closed_gap<.0007
assert .008<lip_open<.018
print('Eyelid separation, mm',round(open_gap*1000,2),round(closed_gap*1000,2),'Jaw control span, mm',round(lip_open*1000,2))
def key(obj,name):
    return bpy.data.objects[obj].data.shape_keys.key_blocks[name].value
for action in bpy.data.actions:
    rig.animation_data.action=action
    sample=[]
    for frame in range(int(action.frame_range[1])+1):
        scene.frame_set(frame)
        for name,control in [('Mouth','Jaw'),('BrowFibers','BrowLiftL'),('Lashes','Blink'),('Fingernails','PalmL')]:
            assert abs(key(name,control)-keys[control].value)<.00001,(name,control)
        assert abs(key('Iris','LookEast')-rig['LookEast'])<1e-5
        sample.append((rig['LookEast']-rig['LookWest'],rig['BrowLiftL'],rig['BrowLiftR'],rig['Jaw'],rig['Blink'],
            min(rig.pose.bones['FootR'].head.z,rig.pose.bones['FootL'].head.z)))
    values=np.array(sample)
    assert np.isfinite(values).all() and np.max(abs(values))<=1.001
    assert np.ptp(values[:,0])>.18,action.name
    if action.name=='Walk':assert abs(values[:,5]-.103).max()<.006
    if action.name=='Greet':
        assert np.max(values[:,1]-values[:,2])>.12
        assert np.ptp(values[:,3])>.45
        assert np.max(values[:,4])>.93
    print(action.name,len(values),'samples. Gaze range',round(np.ptp(values[:,0]),3),'Peak blink',round(values[:,4].max(),3))
print('Validated 14 neutral identity keys, facial drivers and 10 motions at 60 Hz')
