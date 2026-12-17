"""Canopy reach rig. Rebuild the sampled timeline in src/placement.js with Blender Python."""
from pathlib import Path
import json, math, bpy
root=Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.fps=60
scene.frame_start,scene.frame_end=1,55
def control(name,size,parent=None):
    o=bpy.data.objects.new(name,None)
    scene.collection.objects.link(o)
    o.empty_display_type='CUBE'
    o.empty_display_size=size
    o.parent=parent
    return o
tray=control('Item | lift, extend, set',.083)
hands=[control(name,.047,tray) for name in ['Wrist.L','Wrist.R']]
# View space: +X right, +Y into the scene, +Z up. Wrist values are absolute
# from the tray. Runtime applies the width of the real held item to each hand.
for f,x,y,z,pitch,yaw,bank,grip,spread,back,down,roll in [
    (1,.08,.486,-.227,.16,-.21,-.07,.36,.087,-.093,.001,0),
    (4,.064,.446,-.184,.11,-.185,-.047,.32,.087,-.093,.001,-.03),
    (10,.019,.631,-.092,.051,-.069,-.017,.32,.087,-.093,.001,-.051),
    (15,.002,.776,-.041,0,0,0,.34,.087,-.093,.001,-.013),
    (17,0,.788,-.042,0,0,0,.36,.087,-.093,.001,0),
    (19,0,.788,-.042,0,0,0,.83,.119,-.095,.004,.19),
    (22,.008,.72,-.065,.022,.003,0,.93,.166,-.142,-.015,.29),
    (25,.019,.578,-.183,.131,.016,.028,.79,.169,-.169,-.055,.18),
    (28,.016,.42,-.48,.29,.045,.05,.46,.134,-.194,-.1,.06)
]:
    tray.location=(x,y,z)
    tray.rotation_euler=(pitch,-bank,yaw)
    for prop in ['location','rotation_euler']:tray.keyframe_insert(prop,frame=f*2-1)
    for side,w in zip([-1,1],hands):
        w.location=(spread*side,back,down)
        w.rotation_euler=(-1.09,-side*(.38+roll),side*(.18+roll*.7))
        w['open']=grip
        for prop in ['location','rotation_euler','["open"]']:w.keyframe_insert(prop,frame=f*2-1)
for label,frame in [('Brace',4),('Reach',10),('Contact',17),('Release',19),('Return',22)]:
    scene.timeline_markers.new(label,frame=frame*2-1)
samples=[]
for f in range(1,56):
    scene.frame_set(f)
    row=[]
    for obj in [tray,*hands]:
        x,y,z=obj.location
        a,b,c=obj.rotation_euler
        row.extend([x,z,-y,a,c,-b])
    row.append(hands[1]['open'])
    samples.append([round(v,5) for v in row])
scene.frame_set(1)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(root/'cast/PlacementReach.blend'))
src=root/'src/placement.js'
text=src.read_text(encoding='utf-8-sig')
before,rest=text.split('// start baked placement')
_,after=rest.split('// end baked placement')
src.write_text(before+'// start baked placement\nconst placementTrack='+json.dumps(samples,separators=(',',':'))+'\n// end baked placement'+after,encoding='utf-8')
