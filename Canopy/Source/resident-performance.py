"""Canopy cast. Independent 60 Hz idle and greeting performances.
The original rig's transform clips stay reusable. Mouth, eyes, eyebrows,
hands and expression channels are private actions with individual timing.
Run this file alone with bpy to repack edits from assets/Residents.blend.
"""
from pathlib import Path
import base64, json, math
import numpy as np
import bpy
root=Path(__file__).resolve().parent
IDLE=222*5
GREETING=132
# per-character direction, in frames. Small differences in hold time and
# which part of the face leads a change matter more than a large amplitude.
# blink beats, attention shifts, greeting blink, mouth beats, brow lead,
# smile amplitude, dominant lip corner, resting hand curl
directions={
'Lina':([118,381,579,601,942],[-.21,.28,.12,-.44,.04,.27],82,[20,34,53,65,91,108], .28,.86,.49,.36),
'Teo': ([45,286,634,855,1048],[.34,.04,-.33,.12,-.21,.06],24,[28,39,65,91],-.41,.58,.21,.42),
'Mara':([169,335,351,548,782,987],[.1,-.18,.33,-.06,-.22,.37],63,[17,34,47,59,89], .4,.97,.34,.32),
'Ivo': ([77,395,597,891],[-.39,-.12,.32,.14,-.04,.23],96,[22,43,76,99,111],-.25,.7,.61,.51),
'Sel': ([198,409,445,691,973],[.19,.41,-.14,-.37,.15,.03],43,[18,49,63,96],.22,.55,.38,.38),
'Ner': ([89,273,578,796,1027],[.23,-.17,.05,-.31,.16,.41],15,[25,42,56,72,93],.11,.73,.27,.47),
'Kira':([137,306,534,762,943,972],[-.14,.31,-.33,-.06,.09,.21],72,[13,27,42,55,88,107],-.33,.79,.63,.28),
'Ari': ([203,432,654,690,934],[.12,-.37,.07,.37,-.32,-.15],104,[24,36,54,72,87],.34,.91,.41,.45),
'Jo':  ([59,229,409,734,1043],[-.37,.19,.31,-.04,-.22,.17],36,[27,47,58,81,102],-.23,.62,.54,.31),
'Nico':([146,392,411,627,849,1003],[.23,.07,-.34,.04,.35,-.13],56,[32,49,71,96],-.16,.67,.32,.44)
}
channels=['Blink','Welcome','PalmL','PalmR','EyesWide','BrowLiftL','BrowLiftR','BrowInner','BrowKnit','Jaw','LipTension','RoundLips','SmileBias','LookEast','LookWest','LookHigh','LookLow']
def fields(a):
    return a.layers[0].strips[0].channelbags[0].fcurves
def scalar(f):
    return f.data_path[2:-2] if f.data_path.startswith('["') else ''
def ease(t):
    x=np.clip(t,0,1);return x*x*(3-2*x)
def perform(i,who,clip):
    blinks,glances,helloBlink,vowels,lead,smile,corner,curl=directions[who]
    resting=clip=='Idle'
    n=IDLE if resting else GREETING
    f=np.arange(n+1,dtype='f')
    phase=f*(math.tau/n)
    def beat(at,attack,sustain,decay):
        return ease((f-at+attack)/attack)*(1-ease((f-at-sustain)/decay))
    def wave(cycles,drift):
        return np.sin(phase*cycles+drift+i*.52)
    def blink(at,j):
        # Closing is faster than reopening. Do not split eyelid and lash tracks.
        return beat(at,3+i%3,1+j%2,5+(i+j)%4)
    eyeY=0*f;eyeX=0*f
    signals={}
    if resting:
        breath=wave(5,.09)
        rest=.5+.5*wave(3,.87)
        blinkCurve=np.maximum.reduce([blink(a,j) for j,a in enumerate(blinks)])
        squint=beat(188+9*i,28,34,44)+beat(672+13*i,37,19,51)
        interest=beat(97+11*i,16,18,34)+beat(510+12*i,13,21,39)+beat(989-7*i,25,16,27)
        for j,v in enumerate(glances):
            at=31+j*178+(i*31+j*23)%43
            stop=69+(i*17+j*11)%43
            hold=beat(at,5+j%3,stop,7+i%3)
            correction=beat(at+17,3,stop-25,5)
            eyeX+=v*(hold-.143*correction)
            eyeY+=math.cos(2*i+4*j)*.186*hold-.048*correction
        thought=beat(286+i*8,32,19,48)+beat(881-i*9,29,31,40)
        signals.update(Blink=blinkCurve,Welcome=.042*rest+thought*.14*smile,SmileBias=corner*.27*thought,
             PalmL=curl+.06*wave(4,.08)+.038*interest,PalmR=curl+.056*wave(3,.71)-.057*thought,
             EyesWide=(1-blinkCurve)*(.014+.095*interest),
             BrowLiftL=.03+.041*rest+.19*(1+lead)*interest,BrowLiftR=.051+.025*breath+.18*(1-lead)*interest,
             BrowInner=.029*rest+.11*thought,BrowKnit=.026+.018*breath+.24*squint,
             Jaw=.023*(1+breath)+.066*interest,LipTension=.045*rest+.136*squint,RoundLips=.071*thought)
    else:
        envelope=beat(22+i%6,21,65,35)
        vowel=0*f;rounded=0*f;closed=0*f
        for j,at in enumerate(vowels):
            # A greeting with a few different vowel shapes, small closures
            # and a relaxed trailing consonant. The game displays text only.
            accent=[.57,.313,.418,.27,.49,.234][(i+j)%6]
            vowel+=accent*beat(at,6+j%3,2+(i+j)%3,6)
            rounded+=.32*beat(at-2,4,2,6) if (i+2*j)%3==0 else 0
            closed+=.18*beat(at-7,3,0,5)
        attention=beat(16+2*i,13,13,27)
        answer=beat(vowels[-2]+2,13,5,18)
        blinkCurve=blink(helloBlink,i)
        if i in (1,6):blinkCurve=np.maximum(blinkCurve,blink(helloBlink+18,1)*.91)
        eyeX=glances[0]*beat(11,6,8,6)+glances[1]*beat(101,5,9,7)
        eyeY=.14*attention-.12*answer
        signals.update(Blink=blinkCurve,Welcome=smile*envelope*(1-.2*vowel),SmileBias=corner*envelope,
            PalmR=curl*(1-.98*envelope)+.019*wave(3,.95),PalmL=curl+.053*wave(2,-1)+.06*answer,
            EyesWide=(1-blinkCurve)*(.24*attention+.055*answer),
            BrowLiftL=.59*(1+lead)*attention+.252*(1-lead)*answer,
            BrowLiftR=.56*(1-lead)*attention+.237*(1+lead)*answer,
            BrowInner=.131*envelope+.153*answer,BrowKnit=.075*closed+.163*answer,
            Jaw=.039+vowel,RoundLips=rounded,LipTension=closed)
    signals.update(LookEast=np.maximum(0,eyeX),LookWest=np.maximum(0,-eyeX),LookHigh=np.maximum(0,eyeY),LookLow=np.maximum(0,-eyeY))
    return {k:np.clip(v,0,1) for k,v in signals.items()}
def actions(r,i,who):
    for clip in ('Idle','Greet'):
        action=bpy.data.actions[clip].copy()
        action.name=clip+' · '+who
        action.use_fake_user=True
        n=IDLE if clip=='Idle' else GREETING
        signals=perform(i,who,clip)
        expected=set(channels)
        for curve in fields(action):
            pts=curve.keyframe_points
            key=scalar(curve)
            if key in signals:
                expected.remove(key)
                if len(pts)<n+1:pts.add(n+1-len(pts))
                values=signals[key].copy()
                if clip=='Idle':values[-1]=values[0]
                assert len(pts)==n+1
                samples=np.column_stack([np.arange(n+1),values])
                pts.foreach_set('co',samples.astype('f').ravel())
                for pt in pts:pt.interpolation='LINEAR'
                curve.update()
            elif clip=='Idle':
                # Continuous body loop, staggered relative to the face.
                ptsArray=np.empty((len(pts),2),dtype='f')
                pts.foreach_get('co',ptsArray.ravel())
                ptsArray[:-1,1]=np.roll(ptsArray[:-1,1],-((i*47+13)%222))
                ptsArray[-1,1]=ptsArray[0,1]
                pts.foreach_set('co',ptsArray.ravel());curve.update()
                curve.modifiers.new('CYCLES')
        if expected:raise ValueError('Missing expression controls '+str(expected))
        if clip=='Idle':r.animation_data.action=action
def pack():
    result={'fps':60,'channels':channels,'cast':[]}
    for who in directions:
        item={'name':who}
        for label,n in [('Idle',IDLE),('Greet',GREETING)]:
            a=bpy.data.actions[label+' · '+who]
            curves={scalar(c):c for c in fields(a) if scalar(c)}
            values=np.array([[curves[k].evaluate(i) for k in channels] for i in range(n+1)])
            assert np.isfinite(values).all() and values.min()>-.0001 and values.max()<1.0001
            binary=np.rint(np.clip(values,0,1)*65535).astype('<u2').tobytes()
            item[label]=base64.b64encode(binary).decode('ascii')
        result['cast'].append(item)
    (root/'cast/Residents.json').write_text(json.dumps(result,separators=(',',':'))+'\n',encoding='utf8')
    print('Exported',len(directions)*(IDLE+GREETING+2),'face samples with',len(channels),'channels')
if __name__=='__main__':
    bpy.ops.wm.open_mainfile(filepath=str(root/'assets/Residents.blend'),load_ui=False)
    pack()
