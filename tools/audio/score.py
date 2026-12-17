"""Canopy / Homeward. Original orchestral miniatures and twin-radial synthesis.
Run with Python 3.12 and NumPy plus SoundFile. No samples or network needed.
All synthesis runs offline. The scene uses only decoded Ogg Vorbis buffers.
"""
from pathlib import Path
import sys,os,json,math
root=Path(__file__).resolve().parents[2]
out=root/'data'/'music';out.mkdir(exist_ok=True,parents=True)
sys.path.insert(0,str(root/'Canopy/Source/cache/voicepack'))
os.environ['OPENBLAS_NUM_THREADS']='1'
import numpy as np
import soundfile as sf
from functools import lru_cache
from math import pi,cos,sin,exp,sqrt
sr=32000
rng=np.random.default_rng(4782)
TAU=2*pi
def clock(d):return np.arange(round(sr*d),dtype=np.float32)/sr
def hz(n):return 440*2**((n-69)/12)
def band(count,lo,hi):
 f=np.fft.rfftfreq(count,1/sr)
 a=np.fft.rfft(rng.normal(size=count))
 a*=np.minimum(1,(f/lo)**2)*np.minimum(1,(hi/(f+.1))**2.8)
 a[0]=0
 y=np.fft.irfft(a,n=count).astype('f')
 return y/(y.std()+1e-9)
def ease(v):
 q=np.clip(v,0,1);return q*q*(3-2*q)
# Pitches sound as ensembles, not identical oscillators. Shared waveforms
# retain string-body resonances and brass formants across articulations.
@lru_cache(maxsize=210)
def desk(inst,n):
 d={'pluck':3,'drum':2.3,'bow':.86,'skin':.82,'cym':3}.get(inst,6.55)
 t=clock(d)
 f=hz(n)
 if inst in ('skin','cym'):
  return band(len(t),3800 if inst=='cym' else 1400,11600 if inst=='cym' else 6000)*ease(t/.004)*np.exp(-t*(1.95 if inst=='cym' else 16))
 y=np.zeros_like(t)
 if inst=='drum':
  for ratio,weight in [(1,.81),(1.42,.31),(1.96,.22),(2.38,.16),(2.89,.103),(4.07,.074)]:
   y+=np.sin(TAU*f*ratio*(t-.0023*np.exp(-t*30)))*weight*np.exp(-t*ratio*1.87)
  y+=.138*band(len(t),115,1700)*np.exp(-t*38)
  return y*ease(t/.003)
 if inst=='pluck':
  for h in range(1,min(25,int(13000/f))):
   freq=f*h*(1+1.5e-5*h*h)
   y+=np.sin(TAU*freq*t+.38*h)*sin(.236*pi*h)*np.exp(-t*(2.07+.34*h))/(h**.886)
  return (y+.026*band(len(t),450,3000)*np.exp(-t*70))*ease(t/.0045)
 players={'strings':5,'brass':3,'flute':1,'bow':3,'reed':1}[inst]
 for k in range(players):
  vib={'strings':.0047,'brass':.0018,'flute':.0037,'bow':.0018,'reed':.0032}[inst]
  phase=rng.uniform(0,TAU)
  pitch=f*(1+rng.normal(0,.00225)+vib*np.sin(t*TAU*rng.uniform(4.44,5.72)+phase)*ease(t/.388)
     +.00145*np.sin(t*rng.uniform(3.2,6.8)+phase)-.009*np.exp(-t*14))
  ph=(np.cumsum(pitch,dtype=np.float64)*(TAU/sr)+phase).astype('f')
  a=np.zeros_like(t)
  for h in range(1,min(22,int(12800/f))):
   p=f*h
   if inst in ('strings','bow'):
    magnitude=(.7+.5*exp(-((p-485)/184)**2)+.34*exp(-((p-2100)/702)**2))*(1-.49*cos(1.914*h))/h**1.28
   elif inst=='brass':
    magnitude=(.91+1.42*exp(-((p-528)/327)**2))/h**1.41
   elif inst=='flute':magnitude=[0,1,.191,.1,.073,.024,.017,.011][h] if h<8 else 0
   else:magnitude=(1 if h%2 else .27)/h**1.18
   if magnitude:
    a+=magnitude*np.sin(ph*h+rng.uniform(-.34,.34))*(1-.48*np.exp(-t*7) if h>1 else 1)
  y+=a*(.9+.1*np.cos(t*TAU*rng.uniform(.37,1.17)+phase))
 y/=np.std(y)+1e-6
 y+=band(len(t),1650,6150)*(.043 if inst in ('flute','bow') else .021)
 if inst=='bow':y*=ease(t/.028)*np.exp(-t*7.2)
 return y*.516
def add(signal,start,gain,pan):
 i=round(start*sr)%len(bus)
 pans=[math.cos((pan+1)*pi/4),math.sin((pan+1)*pi/4)]
 for channel in range(2):
  a=signal*(gain*pans[channel])
  cut=min(len(signal),len(bus)-i)
  bus[i:i+cut,channel]+=a[:cut]
  if cut<len(a):bus[:len(a)-cut,channel]+=a[cut:]
def note(kind,bar,n,length,vol,pan):
 w=desk(kind,n)
 start=bar*beat+rng.normal(0,.009 if kind!='drum' else .004)
 length*=beat
 if kind in ('strings','brass','reed','flute'):
  tail=.66 if kind=='strings' else .367
  w=w[:round(sr*(length+tail))]
  t=np.arange(len(w),dtype='f')/sr
  attack=min(length*.37,{'strings':.435,'brass':.312,'reed':.108,'flute':.109}[kind])
  m=ease(t/attack)*ease((len(w)/sr-t)/tail)
  m*=.67+.33*(np.sin(pi*t/(length+tail))**2)
  w=w*m
 else:
  w=w[:round(sr*min(len(w)/sr,length+.15))]
  w=w*ease(np.arange(len(w),0,-1,dtype='f')/(sr*.071))
 add(w,start,vol*rng.uniform(.935,1.065),pan)
def hall(samples):
 n=len(samples)
 dry=[np.fft.rfft(samples[:,i]) for i in range(2)]
 for ch in range(2):
  t=np.arange(n)/sr
  ir=rng.normal(size=n)*np.exp(-t*2.487)*ease((t-.026)/.09)
  for k in (.032,.049,.074,.121,.157):ir[int((k+ch*.002)*sr)]+=rng.uniform(6,10)
  ir/=np.linalg.norm(ir)
  f=np.fft.rfftfreq(n,1/sr)
  filt=np.fft.rfft(ir)/(1+(f/5220)**2)
  wet=(dry[ch]*.81+dry[1-ch]*.34)*filt
  samples[:,ch]=np.fft.irfft(dry[ch]+.52*wet,n=n)
 return samples
# The airfield horn call (D-A-F-E) returns in major at the final departure.
chords={
 'd':(38,45,53,64,69),'a':(33,45,52,60,67),'B':(34,41,53,62,69),
 'g':(31,43,50,58,65),'F':(29,41,48,57,64),'C':(36,43,52,62,67),
 'As':(33,40,50,57,64),'A':(33,40,49,55,64),'D':(38,45,54,62,69),
 'G':(31,43,50,59,66),'b':(35,42,50,61,66),'e':(28,40,47,55,62),
 'Bf':(34,46,53,57,64),'E':(28,40,47,56,62)}
def motif(inst,at,events,dynamic,pan):
 for l,n,v in events:
  if n:note(inst,at,n,max(.18,l-.062),dynamic*v,pan)
  at+=l
call=[(1.5,62,.83),(.5,69,.92),(1,65,.81),(1,64,.64),(2.5,60,.71),(.5,62,.54),(1,57,.52)]
answer=[(2,65,.79),(.75,69,.74),(.25,72,.54),(1,74,1),(1.5,72,.93),(.5,67,.63),(2,64,.78)]
home=[(1.5,62,.85),(.5,69,.85),(1,66,.9),(1,64,.78),(2.5,62,.72),(.5,59,.54),(1,57,.63)]
def score(name,bpm,seq):
 global bus,beat
 beat=60/bpm
 bus=np.zeros((round(sr*len(seq)*4*beat),2),'f')
 for i,k in enumerate(seq):
  s=i*4;a,b,c,d,e=chords[k];p=i/len(seq)
  dynamic={'quiet':.63+.16*sin(p*TAU),'tension':.61+.32*p,'combat':.82+.17*sin(pi*p),'hope':.41+.72*ease((p-.17)*1.52)}[name]
  if name=='hope' and i==15:dynamic=.72
  for n,v,pan,dt in [(a,.62,.14,-.039),(b,.434,.43,.01),(c,.35,-.18,.06),(d,.276,-.46,.158),(e,.179,-.65,.22)]:
   note('strings',s+dt,n,3.91,dynamic*v,pan)
  if name in ('quiet','hope'):
   if i%3!=2:
    for j,t in enumerate((.03,1.52,2.01,2.75,3.49)):
     if j==3 and i%2==0:continue
     n=[b,c+12,d+12,e,c][j]
     note('pluck',s+t,n,2.25,[.48,.246,.177,.151,.14][j],-.32+.16*j)
   if i in (2,6,11,12):note('flute',s+.42,e+12,2.67,.105,.464)
  if name in ('tension','combat'):
   for j in range(8):
    if name=='tension' and (j%2 or i%4==0 and j>3):continue
    if j==6 and i%2:continue
    accent=[1,.44,.53,.75,.54,.4,.87,.42][j]
    note('bow',s+.5*j,[b,b,c,b,d-12,c,b,c][j],.51,accent*.7*dynamic,.49-j*.12)
   if i%2==0:note('brass',s,a+12,2.79,.306*dynamic,.21)
   if name=='combat' or i%3==2:note('drum',s,a-3,3.4,.78*dynamic,.048)
   if i%2:note('drum',s+3.5,b-11,1.88,.41,.156)
  if name=='combat':
   note('bow',s+.06,d,1,.47,-.58)
   for j in [1,2.48,3,3.733]:
    if j>3 and i%2==0:continue
    note('skin',s+j,50,.61,.156 if j==3 else .09,.31)
   note('drum',s+1.51,b-9,1.95,.61,-.26)
   if i%4==0:note('cym',s,71,3.68,.124,-.45)
  if name=='hope' and i>6:
   note('drum',s,a-5,2.41,.432,.16)
   if i==12:note('cym',s,70,3.53,.135,-.51)
   for j in [0,1.5,2,3]:
    note('bow',s+j,b,1,.336 if j==0 else .21,.44)
   note('brass',s+.115,c,3.51,.237,.41)
 if name=='quiet':
  motif('reed',1.5,call,.298,.25)
  motif('flute',16.5,[(l,n+12,v) for l,n,v in answer],.293,-.18)
  motif('brass',32,call,.243,.19)
  motif('reed',40,[(1.5,62,1),(.5,60,.72),(1,57,.79),(1,53,.59),(3.5,52,.63)],.291,.26)
 if name=='tension':
  for i in (2,18,34):
   motif('reed',i,[(1,69,.48),(.5,70,.61),(.5,0,0),(3,64,.62)],.302,-.34)
  motif('brass',24,call,.34,.22)
 if name=='combat':
  for i in [0,32]:
   motif('brass',i,call,.513,.05)
   motif('strings',i+8,[(d,n+12,v) for d,n,v in answer],.447,-.456)
  motif('brass',48,[(1.5,65,.9),(.5,69,.88),(2,74,.87),(2,72,.85),(2,69,.75),(4,65,.8),(2,64,.78),(2,61,.82)],.42,.21)
 if name=='hope':
  motif('reed',0,home,.33,.18);motif('flute',9,[(1.5,78,.8),(.5,76,.78),(2,74,.78),(2,69,.66)],.316,-.35)
  motif('brass',16,home,.421,.26)
  soaring=[(2,66,.88),(1,67,.8),(1,69,.75),(2.5,71,.91),(.5,69,.68),(1,66,.75)]
  motif('strings',24,[(l,n+12,v) for l,n,v in soaring],.408,-.36)
  motif('brass',32,home,.536,.16)
  motif('strings',32,[(l,n+12,v) for l,n,v in home],.354,-.51)
  motif('brass',40,soaring,.617,.11)
  for inst,octave,g,pan in [('brass',0,.571,.14),('strings',12,.473,-.431)]:
   motif(inst,48,[(d,n+octave,v) for d,n,v in [(2,69,.94),(1,71,.97),(1,74,1),(2.5,76,.97),(.5,74,.83),(1,69,.76),(4,66,.84),(3.5,62,.58)]],g,pan)
 emit(name,hall(bus))
def engine():
 global bus
 t=clock(12)
 bus=np.zeros((len(t),2),'f')
 for i in range(2):
  # Two independent periodic pulse trains and filtered air turbulence.
  f=(481+5*i)/12
  x=TAU*f*t+1.72*np.sin(TAU*3*t/12+i)+.39*np.sin(TAU*11*t/12-i)
  v=.47*np.sin(x)+.39*np.sin(2*x+.63)+.231*np.sin(x*3+.32)
  for h in range(4,22):v+=.458/h**.81*np.sin(h*x+.4*h)
  rotor=1+.49*np.sin(x*3)+.175*np.cos(2*x+.3)
  v+=.251*rotor*band(len(t),76,563)
  v+=.072*band(len(t),370,1714)
  add(v,0,.7,.61 if i else -.61)
 emit('propeller',bus)
def emit(name,samples):
 samples-=samples.mean(axis=0)
 samples=.916*np.tanh(samples*(.173/np.sqrt(np.mean(samples**2))))
 filename=out/(name+'.ogg')
 # libsndfile uses stack workspace per block on Windows.
 with sf.SoundFile(filename,mode='w',samplerate=sr,channels=2,subtype='VORBIS',compression_level=.58) as writer:
  for i in range(0,len(samples),8192):writer.write(samples[i:i+8192])
 data,rate=sf.read(filename)
 assert data.shape==samples.shape and rate==sr and np.isfinite(data).all()
 peak=float(np.max(np.abs(data)))
 rms=float(np.sqrt(np.mean(data**2)))
 seam=float(np.max(np.abs(data[0]-data[-1])))
 assert peak<1.0 and .09<rms<.22 and seam<.12
 journal[name]={'seconds':len(data)/sr,'sampleRate':rate,'channels':2,'peak':peak,'rms':rms,'seamDelta':seam,'bytes':filename.stat().st_size}
 print(name,journal[name],flush=True)
journal={}
engine()
score('quiet',64,['d','a','B','F','F','C','g','As','d','B','g','A'])
score('tension',80,['d','d','Bf','a','g','Bf','d','As','d','g','Bf','A'])
score('combat',120,['d','B','F','C','g','d','Bf','A','d','a','F','C','g','B','d','A'])
score('hope',76.8,['D','b','G','D','D','b','G','A','D','b','G','D','G','As','D','D'])
evidence=root/'evidence/9/music';evidence.mkdir(exist_ok=True,parents=True)
(evidence/'loops.json').write_text(json.dumps(journal,indent=2)+'\n')

