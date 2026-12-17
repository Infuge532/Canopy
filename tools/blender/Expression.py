"""Story facial performances, 60 Hz. Run with Canopy/Source/cache/blender/python.exe."""
import bpy,math,json,base64
from pathlib import Path
root=Path(__file__).resolve().parents[2]
p=root/'Canopy/Source'
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.fps=60
scene.render.fps_base=1.0
scene.frame_start=1
bpy.context.preferences.filepaths.save_version=0
with bpy.data.libraries.load(str(p/'assets/villager.blend')) as (src,dst):
    dst.objects=['Resident','Lashes','BrowFibers','Iris','Mouth']
parts=[]
for obj in dst.objects:
    obj.parent=None
    obj.modifiers.clear()
    obj.animation_data_clear()
    scene.collection.objects.link(obj)
    keys=obj.data.shape_keys
    keys.animation_data_clear()
    for k in keys.key_blocks:
        k.slider_min=-1
        k.value=0
    parts.append(keys)
channels='BrowLiftL BrowLiftR BrowInner BrowKnit Blink EyesWide Welcome SmileBias LipTension RoundLips Jaw LookEast LookWest LookHigh LookLow'.split()
# Two-second takes. The two brow peaks are offset, gaze leads a change in intent.
# L/R raise, medial lift, furrow, lid press, widen, corner pull, asymmetry, lip tension, gaze.
poses={
 'idle':(.12,.05,.06,.08,.055,.06,.035,.025,.025,.1),
 'stern':(-.19,-.09,.04,.89,.29,0,-.14,-.29,.39,-.25),
 'wry':(1.10,-.13,.12,.10,.22,.03,.64,.96,.02,.31),
 'concerned':(.46,.61,.95,.29,.03,.54,-.13,.07,.33,-.17),
 'warm':(.31,.48,.25,.06,.27,0,.91,-.54,.03,.19),
 'urgent':(.84,.96,.66,.37,0,1.13,-.12,.10,.19,.13),
 'tired':(-.12,.17,.61,.14,.41,.02,-.06,.20,.17,-.08),
 'curious':(-.16,.99,.39,.21,.02,.35,.11,-.4,.03,.4),
 'grave':(.14,-.06,.35,.65,.16,0,-.19,-.13,.23,-.20)
}
def key(t,v):
    for part in parts:
        for n,x in zip(channels,v):
            shape=part.key_blocks.get(n)
            if shape:
                shape.value=x
                shape.keyframe_insert(data_path='value',frame=t,group='Story expression')
takes={}
def take(name,frames):
    first=1 if not takes else max(b for a,b in takes.values())+6
    takes[name]=[first,first+frames]
    scene.timeline_markers.new(name,frame=first)
    return first
for j,(name,values) in enumerate(poses.items()):
    first=take(name,120)
    for f,k,gaze,blink in [(0,.55,0,0),(9,.48,.18,0),(17,.71,.79,0),(26,1,1,0),(40,.93,.88,0),(51,.99,.62,0),(66,.78,.38,0),(77,.65,.19,0),(82,.59,-.1,.99),(89,.64,-.27,0),(101,.76,-.31,0),(112,.57,-.09,0),(120,.55,0,0)]:
        l,r,inner,knit,lid,wide,smile,bias,tense,look=values
        lead=.16*math.sin(f*math.pi/30)
        x=look*gaze
        y=(-.45 if name=='tired' else -.15 if name in ('grave','stern') else .11)*gaze
        close=blink+lid*k*(1-blink)
        key(first+f,[l*(k+lead),r*(k-lead),inner*k,knit*k,close,wide*k*(1-close),smile*k,bias*k,tense*k,.02,.025,max(0,x),max(0,-x),max(0,y),max(0,-y)])
for name,(jaw,purse,spread,tension) in {
    'ah':(.94,.08,.16,.03),'ee':(.36,.02,.50,.04),'oh':(.67,.79,-.05,.02),
    'oo':(.35,.99,-.07,.01),'mbp':(.012,.16,0,.31),'fv':(.145,.04,.11,.32),
    'rest':(.08,.055,.03,.12)
}.items():
    first=take(name,18)
    for f,k,round_k in [(0,.25,.4),(4,.83,.95),(7,1,1),(11,.91,.77),(15,.51,.45),(18,.25,.4)]:
        key(first+f,[0]*6+[spread*k,0,tension*k,purse*round_k,jaw*k]+[0]*4)
scene.frame_end=max(b for a,b in takes.values())
samples=bytearray()
for f in range(1,scene.frame_end+1):
    scene.frame_set(f)
    for n in channels:
        v=next(k.key_blocks[n].value for k in parts if n in k.key_blocks)
        samples.append(round(max(-1.26,min(1.26,v))*100)+127)
scene.frame_set(takes['wry'][0]+48)
bpy.ops.wm.save_as_mainfile(filepath=str(root/'source_assets/Expression.blend'),compress=True)
js=p/'src/expression.js'
raw=js.read_text(encoding='utf-8')
baked=json.dumps(dict(channels=channels,takes=takes,samples=base64.b64encode(samples).decode('ascii')),separators=(',',':'))
js.write_text(raw.split('// BEGIN BLENDER BAKE')[0]+'// BEGIN BLENDER BAKE\n const baked='+baked+'\n // END BLENDER BAKE'+raw.split('// END BLENDER BAKE')[1],encoding='utf-8')
print('Expression.blend:',len(takes),'takes,',len(samples),'samples')

