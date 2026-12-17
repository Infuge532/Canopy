"""Offline CMU/ASF -> Blender -> official Rokoko mapping + retarget -> game tracks.
Run with Canopy/Source/cache/blender/python.exe. No add-on startup, authentication,
network, or source edits. Only the detector, bone lists and retarget operator load.
"""
from pathlib import Path
import bpy, math, json, gzip, base64, hashlib, sys, types, re, struct, importlib
import numpy as np
from mathutils import Vector as V,Matrix as M,Euler
R=Path(__file__).resolve().parents[2]
src=R/'Canopy/Source';cache=src/'cache/mocap'
addon=cache/'rokoko-studio-live-blender-master'
out=R/'evidence/cast-refit/capture';out.mkdir(exist_ok=True,parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
sc=bpy.context.scene;sc.render.fps=60;sc.render.fps_base=1
# Keep the desktop panels and live receiver out of a headless batch. Use Blender
# properties equivalent to those the retarget panel registers. Leave the actual
# Rokoko detection, armature helpers and constraint creation unmodified.
def namespace(n,folder):
    m=types.ModuleType(n);m.__path__=[str(folder)];sys.modules[n]=m;return m
namespace('rsl',addon)
for name in ('core','operators','panels'):namespace('rsl.'+name,addon/name)
class Pair(bpy.types.PropertyGroup):
    bone_name_source:bpy.props.StringProperty()
    bone_name_target:bpy.props.StringProperty()
bpy.utils.register_class(Pair)
namespace('rsl.panels.retargeting',addon/'panels').BoneListItem=Pair
namespace('rsl.core.animation_lists',addon/'core')
namespace('rsl.operators.detector',addon/'operators')
S=bpy.types.Scene
S.rsl_retargeting_armature_source=bpy.props.PointerProperty(type=bpy.types.Object)
S.rsl_retargeting_armature_target=bpy.props.PointerProperty(type=bpy.types.Object)
S.rsl_retargeting_bone_list=bpy.props.CollectionProperty(type=Pair)
S.rsl_retargeting_use_pose=bpy.props.StringProperty(default='REST')
S.rsl_retargeting_auto_scaling=bpy.props.BoolProperty(default=False)
from rsl.core import detection_manager as mapper
from rsl.operators import retargeting as ret
ret.custom_schemes_manager.save_retargeting_to_list=lambda:None
mapper.load_detection_lists()
print('Blender',bpy.app.version_string,'Rokoko operator:',ret.RetargetAnimation.bl_idname)
# Inverse bind matrices give the real field body dimensions. Normalize its units
# to CharacterCore's standing height, and open the A-pose into a matched T rest.
raw=base64.b64decode(json.loads(gzip.decompress((src/'packed/DATA.json.gz').read_bytes()))['field'])
off=20+struct.unpack_from('<I',raw,12)[0];doc=json.loads(raw[20:off])
skin=doc['skins'][0];ac=doc['accessors'][skin['inverseBindMatrices']]
offset=off+8+doc['bufferViews'][ac['bufferView']].get('byteOffset',0)+ac.get('byteOffset',0)
bind={}
for i,index in enumerate(skin['joints']):
    name=re.sub('_0*[0-9]+$','',doc['nodes'][index]['name'].split(':')[-1])
    bind[name]=V(np.linalg.inv(np.frombuffer(raw,dtype='<f4',count=16,offset=offset+64*i).reshape(4,4).T)[:3,3])
scale=1.78/(bind['HeadTop_End'].y-bind['LeftToeBase'].y)
cmuToBlend=M(((1,0,0),(0,0,-1),(0,1,0)))
bind={k:cmuToBlend@((v-V((0,bind['LeftToeBase'].y,0)))*scale) for k,v in bind.items()}
mapping={'Hips':['root'],'Spine':['lowerback'],'Spine1':['upperback'],'Spine2':['thorax'],'Neck':['lowerneck'],'Head':['upperneck','head']}
parents={'Hips':None,'Spine':'Hips','Spine1':'Spine','Spine2':'Spine1','Neck':'Spine2','Head':'Neck'}
for s in ['Left','Right']:
    sign=1 if s=='Left' else -1
    for b,a,par in [('Shoulder','clavicle','Spine2'),('Arm','humerus',s+'Shoulder'),('ForeArm','radius',s+'Arm'),('Hand','wrist hand',s+'ForeArm'),('UpLeg','femur','Hips'),('Leg','tibia',s+'UpLeg'),('Foot','foot',s+'Leg'),('ToeBase','toes',s+'Foot')]:
        mapping[s+b]=[s[0].lower()+k for k in a.split()];parents[s+b]=par
    u,v,w=[bind[s+b] for b in ('Arm','ForeArm','Hand')]
    bind[s+'ForeArm']=u+V((sign*(v-u).length,0,0))
    bind[s+'Hand']=bind[s+'ForeArm']+V((sign*(w-v).length,0,0))
    for part in ['Leg','Foot','ToeBase']:
        bind[s+part].x=bind[s+'UpLeg'].x
def source_rest(subject):
    # The two performers have different recorded segment lengths and shoulder
    # breadths. Combine winding DOFs onto the matching humanoid chain in T rest.
    lengths={};dirs={}
    for part in (cache/(subject+'.asf')).read_text().split(':bonedata')[1].split(':hierarchy')[0].split('begin')[1:]:
        row={v[0]:v[1:] for v in (line.split() for line in part.splitlines() if line.strip())}
        k=row['name'][0]
        lengths[k]=float(row['length'][0])*.0254/.45
        dirs[k]=cmuToBlend@V(tuple(map(float,row['direction'])))
    step=lambda k:dirs[k]*lengths[k]
    rest={'Hips':bind['Hips'].copy()}
    p=rest['Hips'].copy()
    for n,key in [('Spine','lowerback'),('Spine1','upperback'),('Spine2','thorax'),('Neck','lowerneck'),('Head','upperneck'),('HeadTop_End','head')]:
        rest[n]=p+step(key);p=rest[n]
    for s in ('Left','Right'):
        a=s[0].lower()
        u=V((1 if a=='l' else -1,0,0))
        rest[s+'Shoulder']=rest['Spine2']+.23*step(a+'clavicle')
        rest[s+'Arm']=rest['Spine2']+step(a+'clavicle')
        rest[s+'ForeArm']=rest[s+'Arm']+u*lengths[a+'humerus']
        rest[s+'Hand']=rest[s+'ForeArm']+u*(lengths[a+'radius']+lengths[a+'wrist'])
        rest[s+'UpLeg']=rest['Hips']+step(a+'hipjoint')
        rest[s+'Leg']=rest[s+'UpLeg']-V((0,0,lengths[a+'femur']))
        rest[s+'Foot']=rest[s+'Leg']-V((0,0,lengths[a+'tibia']))
        rest[s+'ToeBase']=rest[s+'Foot']+V((0,-1,-.24)).normalized()*lengths[a+'foot']
    return rest
def armature(name,prefix='',bind=bind):
    a=bpy.data.armatures.new(name);o=bpy.data.objects.new(name,a);sc.collection.objects.link(o)
    ret.utils.set_active(o);bpy.ops.object.mode_set(mode='EDIT')
    for b,par in parents.items():
        bone=a.edit_bones.new(prefix+b);bone.head=bind[b]
        tail=next((c for c in parents if parents[c]==b),None)
        if tail:bone.tail=bind[tail]
        elif b=='Head':bone.tail=bind['HeadTop_End']
        elif b.endswith('Hand'):bone.tail=bind[b]+V((.084 if b.startswith('Left') else -.084,0,0))
        else:bone.tail=bind[b]+V((0,-.09,0))
        if par:bone.parent=a.edit_bones[prefix+par]
    bpy.ops.object.mode_set(mode='OBJECT')
    return o
def angles(v):return Euler(tuple(math.radians(float(q)) for q in v),'XYZ').to_matrix()
def read(subject):
    text=(cache/(subject+'.asf')).read_text()
    data={}
    for part in text.split(':bonedata')[1].split(':hierarchy')[0].split('begin')[1:]:
        row={v[0]:v[1:] for v in (line.split() for line in part.splitlines() if line.strip())}
        data[row['name'][0]]=(angles(row['axis'][:3]),row.get('dof',[]))
    data['root']=(M.Identity(3),['rx','ry','rz'])
    return data
def frames(id):
    rows=[]
    for line in (cache/(id+'.amc')).read_text().splitlines():
        row=line.split()
        if not row or row[0][0] in '#:':continue
        if row[0].isdigit():rows.append({});continue
        if len(rows)%2:rows[-1][row[0]]=list(map(float,row[1:]))
    return rows[::2]
def source_anim(obj,id,rows):
    axes=read(id[:2])
    arm=obj.data.bones
    channel={};ref={None:M.Identity(3)}
    for b,links in mapping.items():
        # The ASF femur and tibia rest axes splay outward while our rig stands
        # neutral. Apply the matching ASF rest correction to those axes.
        ref[b]=axes[links[0]][0] if b.endswith(('UpLeg','Leg')) else M.Identity(3)
        E=arm[b].matrix_local.to_3x3()
        channel[b]=(E.inverted()@cmuToBlend@ref[parents[b]].inverted(),ref[b]@cmuToBlend.inverted()@E)
    previous={};keyframes={}
    for j,row in enumerate(rows):
        for b,links in mapping.items():
            left,right=channel[b];r=left
            for joint in links:
                axis,dof=axes[joint];vv=row[joint]
                values=vv[3:] if joint=='root' else vv
                d=dict(zip(dof,values))
                rot=angles([d.get(k,0) for k in ['rx','ry','rz']])
                r=r@axis@rot@axis.inverted()
            q=(r@right).to_quaternion()
            if b in previous and q.dot(previous[b])<0:q.negate()
            previous[b]=q
            keyframes.setdefault((b,'rotation_quaternion'),[]).append(tuple(q))
        p=cmuToBlend@(V(row['root'][:3])*(.0254/.45))
        keyframes.setdefault(('Hips','location'),[]).append(tuple(arm['Hips'].matrix_local.to_3x3().inverted()@(p-bind['Hips'])))
    action=bpy.data.actions.new(name='CMU '+id);action.use_fake_user=True
    obj.animation_data_create().action=action
    slot=action.slots.new('OBJECT',obj.name);obj.animation_data.action_slot=slot
    bag=action.layers.new('Vicon 60 Hz').strips.new(type='KEYFRAME').channelbags.new(slot)
    for (bone,attr),vals in keyframes.items():
        for k in range(len(vals[0])):
            fc=bag.fcurves.new(data_path='pose.bones["'+bone+'"].'+attr,index=k)
            pts=fc.keyframe_points;pts.add(len(vals))
            pts.foreach_set('co',np.column_stack((np.arange(1,len(vals)+1),np.array(vals)[:,k])).astype('f').flatten())
            fc.update()
    return action

def process(id,rows):
    global report
    source=armature('Vicon '+id,bind=source_rest(id[:2]))
    target=armature('Field '+id,'mixamorig:')
    sc.rsl_retargeting_armature_source=source
    sc.rsl_retargeting_armature_target=target
    sc.frame_set(1)
    source_anim(source,id,rows)
    detected=mapper.detect_retarget_bones()
    print('Rokoko mapped',len(detected),'bones on',id)
    sc.rsl_retargeting_bone_list.clear()
    report['maps'][id]=detected
    for name in mapping:
        target_name=detected.get(name,('',))[0]
        if not target_name:raise KeyError('Rokoko failed to match '+name)
        item=sc.rsl_retargeting_bone_list.add()
        item.bone_name_source=name;item.bone_name_target=target_name
    result=bpy.ops.rsl.retarget_animation()
    assert 'FINISHED' in result
    target.animation_data.action.use_fake_user=True
    return target,source
report={'maps':{},'maxTransferErrorMeaning':'Max root distance (metres) or absolute rotation element delta, sampled every 20 frames on pelvis, wrists and ankles.'}
bpy.utils.register_class(ret.RetargetAnimation)
if '--probe' in sys.argv:
    target,source=process('02_01',frames('02_01')[:18])
    for f in [1,9,17]:
        sc.frame_set(f);print(f,target.pose.bones['mixamorig:LeftHand'].head[:])
    sys.exit(0)

def take(target,source,count):
    B=target.pose.bones
    def bone(name):return B['mixamorig:'+name]
    def rot(name):
        p=bone(name)
        return p.matrix.to_3x3()@p.bone.matrix_local.to_3x3().inverted()
    frames=[];yaw=[];rotations=[];checks=[];feet=[]
    for f in range(1,count+1):
        sc.frame_set(f)
        eye=bone('Head').head+rot('Head')@V((0,-.089,.088))
        fists=[bone(s+'Hand').head.lerp(bone(s+'Hand').tail,.82) for s in ('Left','Right')]
        elbows=[bone(s+'ForeArm').head for s in ('Left','Right')]
        pelvis=rot('Hips');trunk=rot('Spine2')
        def angle(m):return math.atan2(m[1][0],m[0][0])
        yaw.append([angle(pelvis),angle(trunk)])
        rotations.append(trunk)
        frames.append([list(v-eye) for v in fists+elbows]+[list(eye),list(bone('Hips').head)])
        feet.append([list(bone(s+'Foot').head) for s in ('Left','Right')])
        if f%20==1:
            for n in ('Hips','LeftHand','RightHand','LeftFoot','RightFoot'):
                original=source.pose.bones[n]
                rotation=original.matrix.to_3x3()@original.bone.matrix_local.to_3x3().inverted()
                checks.append(max(abs(x-y) for a,b in zip(rotation,rot(n)) for x,y in zip(a,b)))
                if n=='Hips':checks.append((original.head-bone(n).head).length)
    return np.array(frames),np.unwrap(np.array(yaw),axis=0),rotations,np.array(feet),max(checks)
def moving(x,k):
    win=np.hanning(2*k+1)
    return np.convolve(np.pad(x,(k,k),'edge'),win/win.sum(),mode='valid')
def wrap(r):return np.arctan2(np.sin(r),np.cos(r))
def peaks(v,space,threshold):
    cand=[i for i in range(2,len(v)-2) if v[i]>threshold and v[i]>=v[i-1] and v[i]>v[i+1]]
    found=[]
    for i in sorted(cand,key=lambda i:-v[i]):
        if all(abs(i-j)>space for j in found):found.append(i)
    return sorted(found)
def events(values):
    events=[]
    for k,sign in [(0,-1),(3,1)]:
        z=moving(-values[:,k+2],3)
        for peak in peaks(z,14,.32):
            start=max(0,peak-24)+np.argmin(z[max(0,peak-24):peak])
            end=peak+np.argmin(z[peak:peak+26])
            if min(z[peak]-z[start],z[peak]-z[end])<.115 or peak-start<3 or end-peak<3:continue
            events.append(dict(start=int(start),peak=peak,end=int(end),side=sign))
    return sorted(events,key=lambda e:e['peak'])
def measurements(id,kind,raw):
    xyz,yaw,rotations,feet,err=raw;n=len(xyz)
    t=np.arange(n)/60
    fit=np.polyfit(t,xyz[:,4],1)
    residual=xyz[:,4]-(t[:,None]*fit[0]+fit[1])
    straight=kind in ['walk','run']
    forward=math.atan2(fit[0,0],-fit[0,1])
    # Gait has one linear trajectory. For a turning clip follow the slow
    # component of body heading, keeping impact twist and gait motion intact.
    ref=np.full(n,forward) if straight else moving(yaw[:,0]+wrap(yaw[:,1]-yaw[:,0])*.64,66)
    if not straight:
        residual=xyz[:,4]-np.column_stack([moving(v,48) for v in xyz[:,4].T])
    values=[]
    for i in range(n):
        frame=M.Rotation(-ref[i],3,'Z')
        def local(v):
            q=frame@V(v)
            return [-q.x,q.z,q.y]
        arms=sum([local(v) for v in xyz[i,:4]],[])
        # Change from Blender Z-up to game Y-up with the actor facing -Z.
        A=M(((-1,0,0),(0,0,1),(0,1,0)))
        e=(A@frame@rotations[i]@A.transposed()).to_euler('YXZ')
        values.append(arms+[float(wrap(yaw[i,0]-ref[i])),e.y,e.x,e.z]+local(residual[i]))
    values=np.array(values)
    if straight:values[:,12:16]-=values[:,12:16].mean(axis=0)
    # Estimate alternating heel contacts from individual swing maxima.
    beats=sorted(peaks(moving(feet[:,0,2],4),21 if kind=='run' else 32,.142)+peaks(moving(feet[:,1,2],4),21 if kind=='run' else 32,.142))
    gaps=np.diff(beats)
    gaps=gaps[(gaps>12)&(gaps<46)]
    beat=float(np.median(gaps))/60 if len(gaps) else 0
    speed=float(np.linalg.norm(fit[0,:2]))
    strikes=events(values) if kind in ['punch','boxing'] else []
    print('RESULT',id,kind,n,'error',round(err,4),'beat',beats[:17],'length',round(beat*speed,3),'strikes',len(strikes),'arm ranges',values[:,:6].min(0).round(3),values[:,:6].max(0).round(3),'eyes',np.ptp(values[:,16:],0).round(3))
    report.setdefault('clips',{})[id]={'samples':n,'time':round(float(t[-1]),4),'maxTransferError':err,
        'peakHandReach':[float(-values[:,2].min()),float(-values[:,5].min())],'swingFrames':beats,'strikes':len(strikes),'footY':[float(feet[:,:,2].min()),float(feet[:,:,2].max())]}
    return dict(source=id,stepSeconds=round(beat,5),stepLength=round(beat*speed,5),speed=round(speed,5),strikes=strikes,frames=values.round(5).tolist())
takes={'walk':'02_01','run':'02_03','punch':'02_05','boxing':'14_01','stairs':'14_21'}
game={'fps':60,'space':'metres from eye, right +X, up +Y, forward -Z, radians','columns':['leftKnucklesXYZ','rightKnucklesXYZ','leftElbowXYZ','rightElbowXYZ','hipsYaw','chestYaw','chestPitch','chestRoll','eyeXYZ'],'clips':{}}
for kind,id in takes.items():
    rows=frames(id)
    target,source=process(id,rows)
    rawtake=take(target,source,len(rows))
    np.savez(cache/(id+'.npz'),xyz=rawtake[0],yaw=rawtake[1],matrices=np.array(rawtake[2]),feet=rawtake[3],error=rawtake[4])
    game['clips'][kind]=measurements(id,kind,rawtake)
    source.hide_set(True);source.hide_render=True
    target.hide_set(kind!='walk');target.hide_render=kind!='walk'
    target['source']=id;target['method']='Rokoko rsl.retarget_animation'
    (cache/'preview.json').write_text(json.dumps(game,separators=(',',':')))
sc.frame_start=1;sc.frame_end=max(len(v['frames']) for v in game['clips'].values());sc.frame_set(1)
bpy.ops.wm.save_as_mainfile(filepath=str(R/'source_assets/Capture.blend'),compress=True)
(out/'transfer.json').write_text(json.dumps(report,indent=2))

# PUBLISH
for kind,start,period in [('walk',16,67),('run',10,45),('stairs',69,106)]:
    clip=game['clips'][kind];clip.update(cycleStart=start,cycleFrames=period)
    if kind=='stairs':
        # Unlike the two straight takes, the stairs clip doubles back.
        hip=np.load(cache/'14_21.npz')['xyz'][:,5]
        meters=float(np.linalg.norm(hip[start+period]-hip[start]))
        clip.update(stepSeconds=round(period/120,5),stepLength=round(meters*.5,5),speed=round(meters*60/period,5))
for kind in ['punch','boxing']:
    game['clips'][kind].update(stepSeconds=0,stepLength=0,speed=0)
def digest(path):return hashlib.sha256(path.read_bytes()).hexdigest()
sources={}
for id in takes.values():
    for filename in [id+'.amc',id[:2]+'.asf']:
        sources[filename]={'url':'http://mocap.cs.cmu.edu/subjects/'+id[:2]+'/'+filename,'sha256':digest(cache/filename)}
sources['rokoko.zip']={'url':'https://codeload.github.com/Rokoko/rokoko-studio-live-blender/zip/refs/heads/master','sha256':digest(cache/'rokoko.zip')}
metadata={'blender':bpy.app.version_string,'source':'Carnegie Mellon University Motion Capture Database, NSF EIA-0196217',
'inputFPS':120,'outputFPS':60,'rokoko':{'operator':ret.RetargetAnimation.bl_idname,'license':'LGPL-3.0','files':{n:digest(addon/n) for n in ['core/detection_manager.py','core/auto_detect_lists/bones.py','operators/retargeting.py']}},
'inputs':sources,'target':'Canopy field.glb normalized to 1.78 m T rest','targetSHA256':hashlib.sha256(raw).hexdigest(),
'notes':'No database files or add-on code embedded. Uses local pose-space conversion, Rokoko automatic detection and native retarget animation operator, including constraint setup and bake. No login or custom scheme persistence.'}
(out/'provenance.json').write_text(json.dumps(metadata,indent=2))
for kind,clip in game['clips'].items():
    assert np.isfinite(np.array(clip['frames'])).all() and len(clip['frames'][0])==19
    if kind in ('punch','boxing'):assert clip['strikes']
    else:assert 0<clip['stepSeconds']<1 and clip['stepLength']>0
for values in report['clips'].values():assert values['maxTransferError']<.001
final=src/'cast/field-capture.json'
draft=final.with_suffix('.json.tmp')
draft.write_text(json.dumps(game,separators=(',',':')))
draft.replace(final)

