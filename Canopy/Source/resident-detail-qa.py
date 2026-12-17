"""Read-only checks for exported resident data, rigs and skin material maps.
Run from Source with cache/blender/python.exe resident-detail-qa.py.
"""
from pathlib import Path
import json
import struct
import bpy
from mathutils.bvhtree import BVHTree
assets=Path(__file__).parent/'assets'
bpy.ops.wm.open_mainfile(filepath=str(assets/'villager.blend'),load_ui=False)
objects=bpy.data.objects
skin=objects['Resident'].data
nails=objects['Fingernails'].data
report={'fingers':{},'hair':{},'materials':{}}
for key in ('Basis','PalmL','PalmR'):
    face=[v.co for v in skin.shape_keys.key_blocks[key].data]
    points=[v.co for v in nails.shape_keys.key_blocks[key].data]
    tree=BVHTree.FromPolygons(face,[tuple(f.vertices) for f in skin.polygons])
    angles=[];gaps=[]
    assert len(nails.polygons)==600
    for digit in range(10):
        alignment=0
        for f in list(nails.polygons)[digit*60:(digit+1)*60]:
            a,b,c,d=(points[i]for i in f.vertices)
            center=(a+b+c+d)/4
            normal=(c-a).cross(d-b).normalized()
            near,n,_,distance=tree.find_nearest(center)
            alignment+=normal.dot(n)
            gaps.append(distance)
        angles.append(alignment/60)
    report['fingers'][key]=dict(minAlignment=round(min(angles),4),maxGapMM=round(1000*max(gaps),4))
    assert min(angles)>.9 and max(gaps)<.001
for style in ('Pony','Wave','Twist','Crop'):
    hair=objects[style+'Fiber']
    assert hair.parent==objects['VillageRig'] and hair.get('detailRange')=='near'
    assert all(f.area>0 for f in hair.data.polygons)
    assert len(hair.data.color_attributes)>0
    report['hair'][style]=len(hair.data.polygons)
buf=(assets/'villager.glb').read_bytes()
size=struct.unpack_from('<I',buf,12)[0]
g=json.loads(buf[20:20+size])
nodes={n['name']:n for n in g['nodes'] if 'name' in n}
for name in ('Fingernails','PonyFiber','TwistFiber','WaveFiber','CropFiber','Linen','Stripe','Cotton','Resident'):
    n=nodes[name]
    assert n.get('extras',{}).get('canopyPortrait')
    p=g['meshes'][n['mesh']]['primitives'][0]
    assert 'skin' in n
    assert all(a in p['attributes']for a in ('POSITION','JOINTS_0','WEIGHTS_0'))
    material=g['materials'][p['material']]
    if name.endswith('Fiber'):
        dye=n.get('extras',{}).get('fiberDye',[])
        assert len(dye)==3 and all(0<v<.1 for v in dye)
    if name.endswith('Fiber') or name=='Fingernails':
        assert 'COLOR_0' in p['attributes']
        if name=='Fingernails':
            assert len(p.get('targets',[]))==2
            clips=[]
            for clip in g['animations']:
                controls=[c for c in clip['channels'] if c['target']['path']=='weights' and g['nodes'][c['target']['node']].get('name')==name]
                assert len(controls)==1
                clips.append(clip['name'])
            assert len(clips)>=10
            report['nailClips']=clips
    else:
        channels=material['pbrMetallicRoughness']
        report['materials'][name]=dict(normal='normalTexture' in material,roughness='metallicRoughnessTexture' in channels)
        assert all(report['materials'][name].values()),(name,material)
report['textures']={}
for name in ('Canopy skin relief','Canopy skin response','Cotton fibre response','Linen fibre response','Stripe fibre response'):
    im=bpy.data.images[name]
    assert im.packed_file is not None and im.colorspace_settings.name=='Non-Color'
    assert min(im.size)>=384
    report['textures'][name]=list(im.size)
report['passed']=True
path=assets.parent/'Checks'/'ResidentDetail220.json'
path.parent.mkdir(exist_ok=True)
path.write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')
print(json.dumps(report))
