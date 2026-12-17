"""Authored Canopy villager actions. Evaluated by villager-workbench.py.
Local forward is -Y in Blender, +Z in the exported game. One Blender frame
corresponds to one 60 Hz sample. World travel is owned by route following.
"""
import bpy, math, os
from pathlib import Path
# Standalone invocation exports the artist-edited file without regenerating keys.
artist_export='rig' not in globals()
if artist_export:
    out=Path(__file__).resolve().parent/'assets'
    bpy.ops.wm.open_mainfile(filepath=str(out/'villager.blend'),load_ui=False)
    scene=bpy.context.scene
    rig=bpy.data.objects['VillageRig']
    if scene.render.fps!=60 or scene.render.fps_base!=1:raise ValueError('Set scene to 60 fps')
from mathutils import Vector, Quaternion
from math import sin,cos,pi,tau,atan2,acos,sqrt
def fade(t):
    t=min(1,max(0,t))
    return t*t*(3-2*t)
def beat(t,start,peak,release,end):
    return fade((t-start)/(peak-start))*(1-fade((t-release)/(end-release)))
def mix(a,b,t):return a+(b-a)*t
# Durations omit the duplicated final loop sample.
spans={'Idle':222,'Walk':76,'Greet':132,'Visit':190,'Startle':31,'Flight':40,
       'Shelter':156,'Cover':211,'Flinch':19,'Settle':64}
rest={b.name:b.bone.matrix_local.to_quaternion() for b in rig.pose.bones}
def angles(name,x=0,y=0,z=0):
    b=rig.pose.bones[name]
    q=rest[name]
    r=Quaternion((0,0,1),y)@Quaternion((0,-1,0),z)@Quaternion((1,0,0),x)
    b.rotation_mode='QUATERNION'
    b.rotation_quaternion=q.inverted()@r@q
def leg(s,suffix,drop,forward,lift,pitch,spread):
    # Solve a two-link triangle for the ankle target, keeping knee flexion
    # positive. Actual bone lengths include the bind pose's bent knee.
    a,b=.42263,.37870
    v=.8-drop-lift
    flex=acos(max(-.99,min(.9998,(v*v+forward*forward-a*a-b*b)/(2*a*b))))
    reach=atan2(forward,v)+atan2(b*sin(flex),a+b*cos(flex))
    hip=.0544-reach
    knee=flex-.1152
    angles('Thigh'+suffix,hip,0,s*spread)
    angles('Shin'+suffix,knee)
    angles('Foot'+suffix,pitch-hip-knee,s*.057,-s*spread)
markers=['Blink','Welcome','PalmL','PalmR','EyesWide','BrowLiftL','BrowLiftR','BrowInner','BrowKnit',
         'Jaw','LipTension','RoundLips','SmileBias','LookEast','LookWest','LookHigh','LookLow']
def sample(label,t):
    a=t*tau;breath=sin(a);slow=cos(a)
    walk=label=='Walk';run=label=='Flight';moving=walk or run
    greeting=label=='Greet';visit=label=='Visit';panic=label=='Startle'
    shelter=label in ('Cover','Shelter');profile=label=='Cover'
    bump=beat(t,0,.22,.28,1) if label=='Flinch' else 0
    start=beat(t,0,.29,.57,1) if panic else 0
    shield=beat(t,.055,.42,.66,1) if panic else 0
    hello=beat(t,.006,.22,.72,.986) if greeting else 0
    pause=beat(t,.11,.32,.67,.93) if visit else 0
    down=fade((t-.06)/.86) if label=='Settle' else 0
    # Small discontinuous gaze changes lead the slower head turns. All
    # motion here is keyed and editable on VillageRig as 60 Hz data.
    blink=beat(t,.421,.444,.454,.493) if label in ('Idle','Cover','Visit') else 0
    if greeting:blink=beat(t,.069,.108,.121,.181)
    if label=='Shelter':blink=beat(t,.23,.264,.271,.342)
    if panic:blink=beat(t,.031,.16,.184,.387)
    blink=max(blink,.96*bump,down)
    rig['Blink']=float(blink)
    rig['Welcome']=hello*(.78+.074*sin(a*2))
    rig['SmileBias']=hello*(.42+.13*sin(a*2.6))
    rig['EyesWide']=(1-blink)*(.84*shield+.29*shelter+.126*run+.13*pause)
    lift=beat(t,.047,.189,.253,.462)*greeting
    rig['BrowLiftL']=.78*lift+.32*pause+.83*start+.17*run+.21*shelter+.09*(1+slow)
    rig['BrowLiftR']=.58*lift+.15*pause+.71*start+.11*run+.13*shelter+.068*(1+slow)
    rig['BrowInner']=.15*hello+.62*start+.35*shelter+.29*bump
    rig['BrowKnit']=.091*(1+breath)+.24*pause+.4*shelter+.63*bump+.36*run
    # A short opening, rounded vowel and relaxed closure follow the greeting.
    syllable=(.51*beat(t,.122,.195,.227,.294)+.29*beat(t,.292,.331,.372,.442)+
              .46*beat(t,.453,.528,.566,.634)+.24*beat(t,.643,.694,.731,.802))
    rig['Jaw']=.068*(1+breath)+greeting*syllable+.52*start+.16*run+.092*shelter+.14*bump+.11*down
    rig['RoundLips']=greeting*(.35*beat(t,.21,.283,.313,.37)+.29*beat(t,.526,.61,.688,.75))+.13*shield
    rig['LipTension']=.27*shield+.28*shelter+.32*bump+.08*pause+.1*run
    sweep=beat(t,.112,.138,.28,.321)-.81*beat(t,.52,.554,.76,.791)
    micro=.094*beat(t,.302,.329,.403,.427)-.084*beat(t,.777,.801,.853,.887)
    horizontal=(sweep*(.18 if greeting else .24 if moving else .77 if shelter else .49)+micro)*(1-down)
    vertical=(.23*beat(t,.137,.166,.286,.337)-.73*pause+.33*shield+.12*slow)*(1-down)
    rig['LookEast']=max(0.,horizontal);rig['LookWest']=max(0.,-horizontal)
    rig['LookHigh']=max(0.,vertical);rig['LookLow']=max(0.,-vertical)
    tension=.34+.25*run+.28*bump+.06*shelter-.26*down
    rig['PalmL']=tension+.068*sin(a+.17)-.14*shield
    rig['PalmR']=max(0,tension-.073*sin(a)-.38*hello-.12*shield)
    weight=(.019*sin(a+.33) if walk else .029*sin(a-.11) if run else .012*sin(a))
    drop=.008+.002*slow
    if walk:drop=.046+.015*cos(2*a-.57)
    if run:drop=.095+.052*sin(2*a-.55)
    if shelter:drop=(.221 if profile else .185)+.011*breath
    drop+=.064*start+.035*bump+.013*hello+.713*down-.135*sin(pi*down)
    yaw=.105*slow if moving else .04*breath
    lean=.027*breath+.044*walk+.294*run+.16*bump-.154*start+.43*shelter+.095*pause
    roll=.023*breath+.055*hello-.093*start+.086*profile+.13*bump
    scan=beat(t,.09,.26,.35,.55)-.74*beat(t,.56,.77,.84,1)
    look=(.2+.41*shelter)*scan+.147*pause-.37*start
    if moving:look=.067*slow if walk else .074*sin(a+.7)
    if label=='Settle':lean=.41*sin(pi*down)
    q=rest['Pelvis']
    rig.pose.bones['Pelvis'].location=q.inverted()@Vector((weight,-.043*start,-drop))
    angles('Pelvis',-1.53*down,-yaw*.57,.018*slow-.083*sin(down*pi))
    angles('Chest',lean,yaw+.17*start+.121*pause,roll)
    angles('Neck',-.45*lean+.14*start,look*.3,.025*slow)
    angles('Head',-.36*lean+.26*shelter+.19*pause+.12*shield+.085*hello*sin(a*2),look*.7,-.61*roll)
    for s,suffix in ((-1,'L'),(1,'R')):
        p=(t+(.5 if s<0 else 0))%1
        forward=.044*s+.013*slow;lift=pitch=0
        spread=.028+.114*shelter+.055*start
        travel=0
        if moving:
            contact=.382 if run else .597
            half=.467 if run else .286
            recovery=max(0,(p-contact)/(1-contact))
            if p<contact:
                travel=1-2*p/contact
            else:
                travel=-1+2*fade(recovery)
            forward=half*travel
            lift=(.365 if run else .112)*sin(pi*recovery)**1.7
            pitch=(.85 if run else .43)*sin(tau*recovery)*sin(pi*recovery)
        elif shelter:forward=.12*s-.058
        elif panic:forward+=s*.086*start
        if down:
            angles('Thigh'+suffix,-.22*down-.68*sin(pi*down),0,s*.09*down)
            angles('Shin'+suffix,.47*down+.92*sin(pi*down))
            angles('Foot'+suffix,-.151*down)
        else:leg(s,suffix,drop,forward,lift,pitch,spread)
        wave=hello if s==1 else 0
        wrist=beat(t,.119,.265,.69,.95) if greeting and s>0 else 0
        check=pause if s<0 else 0
        guard=(1.02+.043*sin(a+s*.65)) if shelter else 0
        swing=(.69 if run else .312)*travel
        upper=swing-.12*run-.035*breath-.41*check-.56*shield-.22*wave-1.42*guard-.25*bump
        elbow=-.152-.075*slow-.113*walk-1.04*run-1.27*check-1.44*shield-1.62*guard-.49*bump
        side=s*(.066+.032*slow+.086*run+.713*wave+.31*check+.52*shield+.138*guard)
        twist=.054*s+.12*wave+.19*shield
        if label=='Settle':
            upper=-.84*sin(pi*down)-.045*down;side=s*(.11+(.5+.08*s)*down);elbow=-.15-.55*sin(pi*down)
        angles('Arm'+suffix,upper,twist,side)
        angles('Elbow'+suffix,elbow,.068*s,-s*(.29*guard+.16*shield)+2.123*wave+.59*check)
        angles('Hand'+suffix,.091*slow-.18*shield,.139*s+.32*check+1.67*wave,.413*wrist*sin(a*3.6)+s*.051*breath)
if not artist_export:
    rig.animation_data_create()
    # Always float controls. A 0-valued initial sample would otherwise
    # create an integer property and quantize subsequent small gaze changes.
    for key in markers:rig[key]=0.0
    for label,length in spans.items():
        action=bpy.data.actions.new(label)
        action.use_fake_user=True
        rig.animation_data.action=action
        for frame in range(length+1):
            sample(label,frame/length)
            for b in rig.pose.bones:
                b.keyframe_insert(data_path='rotation_quaternion',frame=frame)
            rig.pose.bones['Pelvis'].keyframe_insert(data_path='location',frame=frame)
            # An integer-zero pose can change a custom property back to an int.
            # Preserve fractional interpolation even for a take ending at rest.
            for key in markers:
                rig[key]=float(rig[key])
                rig.keyframe_insert(data_path='["'+key+'"]',frame=frame)
        print(label,length+1,'samples')
    rig.animation_data.action=bpy.data.actions['Walk']
    for o in tuple(scene.objects):
        if o.type!='MESH' or not o.data.shape_keys:continue
        for key in markers:
            block=o.data.shape_keys.key_blocks.get(key)
            if not block:continue
            d=block.driver_add('value').driver;d.type='AVERAGE'
            v=d.variables.new();v.type='SINGLE_PROP';v.targets[0].id=rig;v.targets[0].data_path='["'+key+'"]'
    scene.frame_start=0;scene.frame_end=76;scene.frame_set(0)
    bpy.context.preferences.filepaths.save_version=0
# Generated identities are corrective deltas, never additive defaults. Do
# this even on re-export of a master saved while an artist auditioned a face.
skin_object=bpy.data.objects.get('Resident')
if skin_object and skin_object.get('canopyPortrait') and skin_object.data.shape_keys:
    for block in skin_object.data.shape_keys.key_blocks:
        if block.name.startswith(('Profile','Face')):block.value=0
    bpy.context.view_layer.update()
# Export into a temporary asset first so parallel QA builds see only complete files.
dest=out/'villager.glb'
tmp=out.parent/'cache'/'resident-bake.glb'
tmp.parent.mkdir(exist_ok=True)
bpy.ops.export_scene.gltf(filepath=str(tmp),export_format='GLB',export_animations=True,export_extras=True,
    export_animation_mode='ACTIONS',export_frame_range=False,export_frame_step=1,
    export_force_sampling=True,export_optimize_animation_size=False,export_skins=True,export_materials='EXPORT',export_vertex_color='ACTIVE')
import json
blob=tmp.read_bytes()
g=json.loads(blob[20:20+int.from_bytes(blob[12:16],'little')])
names={v['name'] for v in g['animations']}
if set(spans)!=names:raise RuntimeError('Check Blender actions: '+repr(names))
skin_object=bpy.data.objects.get('Resident')
verify_controls=skin_object and skin_object.get('canopyPortrait') and not skin_object.get('authoredPBR')
if verify_controls:
    template=next(m for m in g['meshes'] if m['name']=='Resident')
    initial=dict(zip(template['extras']['targetNames'],template['weights']))
    if any(val for name,val in initial.items() if name.startswith(('Face','Profile'))):raise ValueError('Combined identity')
for clip in g['animations']:
    if verify_controls and not any(c['target']['path']=='weights' for c in clip['channels']):raise ValueError('Missing hand and face animation: '+clip['name'])
    length=max(g['accessors'][key['input']]['count'] for key in clip['samplers'])
    if length!=spans[clip['name']]+1:raise ValueError((clip['name'],length))
    inputs=[g['accessors'][key['input']] for key in clip['samplers']]
    if abs(max(i['max'][0] for i in inputs)-spans[clip['name']]/60)>.00001:raise ValueError('Invalid timing '+clip['name'])
if not {'Resident','ResidentFar','CloseDetail'}.issubset({v.get('name') for v in g['nodes']}):
    raise ValueError('Missing one or more resident LOD meshes')
os.replace(tmp,dest)
if not artist_export:
    if hasattr(bpy.context.preferences.filepaths,'file_preview_type'):bpy.context.preferences.filepaths.file_preview_type='NONE'
    bpy.ops.wm.save_as_mainfile(filepath=str(out/'villager.blend'),compress=True)
