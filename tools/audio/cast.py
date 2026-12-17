"""Build the offline Mission 01 cast and 30 fps lip tracks.

Run with the project's Python from any working directory. Requires the local
Kokoro v1.0 int8 model, v1.0 voices, soundfile, kokoro-onnx, ONNX Runtime,
misaki with its Japanese dictionary and tokenizer. This script never fetches
models, uploads dialogue, or modifies the installed runtime.
"""
from pathlib import Path
import os,sys,json,re,time,hashlib,subprocess
ROOT=Path(__file__).resolve().parents[2]
CACHE=ROOT/'Canopy/Source/cache'
OUT=ROOT/'data/dialogue'
SRC=ROOT/'data/missions/01-bamboo/dialogue.json'
for k in ['OMP_NUM_THREADS','OPENBLAS_NUM_THREADS','MKL_NUM_THREADS','NUMEXPR_NUM_THREADS']:
 os.environ[k]='1'
sys.path.insert(0,str(CACHE/'voicepack'))
os.environ['PYTHONDONTWRITEBYTECODE']='1'
import numpy as np
SR=24000
FPS=30
model=CACHE/'kokoro-v1.0.int8.onnx'
styles=CACHE/'voices-v1.0.bin'
modes=['solo','pair','group']
# primary style, second style, mix, base pace and playback pitch ratio.
# Pitch shifts after synthesis are small and tracked by every lip frame.
def voice(a,b,k,pace,pitch):
 return ('am_'+a,'am_'+b,k,pace,pitch)
cast={
 'jackson':voice('onyx','michael',.28,.98,.937),
 'miller':voice('michael','puck',.24,1.015,.978),
 'hayes':voice('fenrir','onyx',.42,.952,.954),
 'brooks':voice('michael','liam',.36,.984,1.014),
 'ortiz':voice('eric','puck',.23,1.035,.978),
 'walker':voice('echo','santa',.35,1.015,.951),
 'pierce':voice('liam','michael',.22,.956,.974),
 'ellis':voice('puck','echo',.23,1.061,1.018),
 'chen':voice('adam','michael',.4,1.045,1.022),
 'taylor':voice('michael','santa',.33,.979,.958),
 'lewis':voice('fenrir','liam',.35,1.038,1.046),
 'grant':voice('santa','michael',.48,1.002,.943),
 'soldier':('jm_kumo','jm_kumo',0,1.,.972)
}
players=[
 voice('michael','echo',.15,1.,1.035),
 voice('puck','echo',.18,1.022,.97),
 voice('echo','eric',.34,1.016,1.026),
 voice('liam','michael',.39,.947,1.037),
 voice('onyx','adam',.34,.975,.996),
 voice('eric','echo',.21,.987,1.009),
 voice('fenrir','michael',.32,1.03,.973),
 voice('adam','liam',.36,.968,1.016),
 voice('puck','liam',.4,1.073,1.032),
 voice('michael','santa',.25,.961,.988)
]
cast.update({'player'+str(i):v for i,v in enumerate(players)})

def plan():
 dialogue=json.loads(SRC.read_text(encoding='utf-8-sig'))
 lines={};jobs={}
 for section,rows in dialogue.items():
  for i,row in enumerate(rows):
   who=(row.get('voice') or row['speaker']).lower()
   isPlayer='playerTurn' in row or row.get('chorus',False)
   voices=(['player'+str(p) for p in range(10)] if isPlayer else [who])
   lang=row.get('language','en')
   line=lines[row['id']]={**row,'takes':{}}
   seen={}
   for mode in row.get('squadSize',modes):
    text=row.get(mode,row['text'])
    if not text: continue
    keys=line['takes'][mode]=[]
    cap=30
    if 'at' in row and i+1<len(rows) and 'at' in rows[i+1]:
     cap=rows[i+1]['at']-row['at']-.12
    if row.get('chorus'):cap=1.45
    for talker in voices:
     if talker not in cast:raise RuntimeError('Missing profile '+talker)
     key=seen.setdefault((talker,text),row['id']+'-'+mode+('-'+talker if isPlayer else ''))
     keys.append(key)
     jobs[key]={'id':key,'voice':talker,'language':lang,'text':text,'emotion':row['emotion'],'ceiling':cap}
   key=(line['takes'].get('group') or next(iter(line['takes'].values())))[0]
   line['audio']='voices/'+key+'.ogg'
   line['viseme']='visemes/'+key+'.json'
 # Reuse the actual MissionJobs routine for expanded 4–10 player orders.
 parties=json.loads(subprocess.check_output(['node',str(ROOT/'tools/audio/parties.cjs')]))
 for line_id,takes in parties.items():
  row=lines[line_id];row['parties']={}
  for size,text in takes.items():
   key=line_id+'-party'+size
   row['parties'][size]=key
   jobs[key]={'id':key,'voice':'jackson','language':'en','text':text,'emotion':row['emotion'],'ceiling':15}
 return lines,jobs

def session():
 import onnxruntime as ort
 opt=ort.SessionOptions();opt.intra_op_num_threads=4;opt.inter_op_num_threads=1
 opt.add_session_config_entry('session.intra_op.allow_spinning','0')
 opt.log_severity_level=3
 raw=model.read_bytes()
 # The pinned export already includes a named ValueInfoProto for the rounded
 # per-phone duration tensor. Expose it as an additional graph output in memory
 # (ONNX GraphProto field 13 -> 12); the tensor and model weights are unchanged.
 field=b'j8\n\x16/encoder/Cast_output_0'
 if raw.count(field)!=1:raise ValueError('Unexpected Kokoro model, expected v1.0 int8')
 raw=raw.replace(field,b'b'+field[1:])
 return ort.InferenceSession(raw,opt,providers=['CPUExecutionProvider'])

def visemes(audio,ph,durations):
 # The rhythm model's integer lengths include the two padding tokens.
 # Account for pitch, trims and spacings by projecting each boundary to samples.
 edges=np.r_[0,np.cumsum(durations)]
 assert len(durations)==len(ph)+2
 scaled=edges*(len(audio)/edges[-1])
 F=SR//FPS
 window=np.pad(audio,(0,(-len(audio))%F)).reshape(-1,F)
 energy=(np.mean(window**2,axis=1)+1.e-9)**.5
 e=np.minimum(1.,(energy/max(.005,np.percentile(energy,88)))**.516)
 table=[]
 for letter in ' '+ph+' ':
  if letter in 'mpb':a=(.009,.035,.06)
  elif letter in 'fvθð':a=(.1,.2,.02)
  elif letter in 'ɪieɛæjɜɚɝEY':a=(.48 if letter in 'ɛæE' else .25,.71,.02)
  elif letter in 'ɔʊuʉoʌɒwʍOW':a=(.51 if letter in 'ɔɒO' else .34,.035,.86)
  elif letter in 'aɑɐɒɶAɴ':a=(.87,.22,.09)
  elif letter in 'əɹɾlɯ':a=(.34,.22,.18)
  elif letter in 'sztʃʒɕʑ':a=(.18,.39,.06)
  elif letter in ' .,;:!?—…':a=(0.,0.,0.)
  else:a=(.28,.18,.1)
  table.append(a)
 idx=np.searchsorted(scaled[1:],np.arange(len(e))*F+.64*F,side='right')
 shapes=np.asarray(table)[np.minimum(idx,len(table)-1)]
 values=shapes*np.stack((e,e**.62,e**.62),axis=1)
 p=np.pad(values,((1,1),(0,0)))
 values=.24*p[:-2]+.58*p[1:-1]+.18*p[2:]
 values[0]=0;values[-1]=0
 return np.round(values,3).tolist()

def build():
 import soundfile as sf
 from kokoro_onnx.tokenizer import Tokenizer
 start=time.monotonic()
 lines,jobs=plan();allvoices=np.load(styles)
 index={'sampleRate':SR,'fps':FPS,'lines':lines,'clips':{}}
 for name in ('voices','visemes'):(OUT/name).mkdir(exist_ok=True,parents=True)
 en=Tokenizer()
 ja=None
 net=session()
 print('Rendering',len(lines),'lines in',len(jobs),'takes',flush=True)
 def produce(j):
  nonlocal ja
  name=j['voice']
  v,w,blend,pace,pitch=cast[name]
  if j['language']=='ja':
   if not ja:
    from misaki.ja import JAG2P
    ja=JAG2P()
   spoken=ja(j['text'])[0]
  else:
   spoken=en.phonemize(j['text'].replace('’',"'"),'en-us')
  ph=''.join(k for k in spoken if k in en.vocab)
  tokens=[en.vocab[k] for k in ph]
  if len(tokens)<1 or len(tokens)>=510:raise RuntimeError('Unexpected phonemes '+repr(spoken))
  if j['language']=='ja':print(j['text'],spoken,ph,flush=True)
  style=(1-blend)*allvoices[v][len(tokens)-1]+blend*allvoices[w][len(tokens)-1]
  emo=j['emotion']
  if emo in ('commanding','urgent','alert','alarmed','affirming'):pace*=1.097;pitch*=1.021
  if emo in ('quiet','hushed','quiet resolve','grave','exhausted','weary'):pace*=.945;pitch*=.986
  if emo in ('playful','dry humor','weary amusement','wry','delighted'):pitch*=1.025;pace*=1.025
  for attempt in range(2):
   data={'tokens':np.array([[0,*tokens,0]],dtype=np.int64),'style':np.asarray(style.reshape(1,256),dtype=np.float32),'speed':np.array([pace],dtype=np.float32)}
   x,d=net.run(None,data)
   x=x.ravel();d=d.ravel()
   dur=len(x)/(SR*pitch)
   if dur<=j['ceiling']*1.045 or attempt:break
   pace=min(1.28,pace*dur/j['ceiling']*1.035)
  pitch=max(pitch,min(pitch*1.053,len(x)/(SR*j['ceiling'])))
  if not np.isfinite(x).all() or len(x)<2000: raise ValueError((j['id'],x.shape))
  x=np.interp(np.arange(0,len(x)-1,pitch),np.arange(len(x)),x).astype('float32')
  active=x[np.abs(x)>.012]
  if not len(active):raise ValueError(j['id']+' silent')
  vol=.134 if emo in ('commanding','urgent','alert','alarmed') else .093 if emo in ('hushed','quiet','exhausted') else .117
  x=.94*np.tanh(x*(vol/np.sqrt(np.mean(active*active))))
  x[:160]*=np.linspace(0,1,160);x[-160:]*=np.linspace(1,0,160)
  return x,visemes(x,ph,d),ph
 path=OUT/'mission01.json'
 old=json.loads(path.read_text(encoding='utf8'))['clips'] if path.exists() else {}
 # Publish complete existing clips immediately, including Japanese while
 # newly added order variants are rendering.
 for key in jobs:
  if key in old:index['clips'][key]=old[key]
 def save():
  p=OUT/'mission01.next'
  p.write_text(json.dumps(index,ensure_ascii=False,indent=1),encoding='utf8')
  p.replace(path)
 try:
  for num,(key,j) in enumerate(jobs.items(),1):
   audio='voices/'+key+'.ogg'; track='visemes/'+key+'.json'
   digest=hashlib.sha256(json.dumps([j,cast[j['voice']]],sort_keys=True).encode()).hexdigest()[:16]
   if old.get(key,{}).get('source')==digest and (OUT/audio).exists() and (OUT/track).exists() and '--force' not in sys.argv:
    index['clips'][key]=old[key];continue
   x,v,phon=produce(j)
   sf.write(str(OUT/audio),x,SR,format='OGG',subtype='VORBIS')
   (OUT/track).write_text(json.dumps(v,separators=(',',':')),encoding='utf8')
   index['clips'][key]={'audio':audio,'viseme':track,'duration':round(len(x)/SR,5),'voice':j['voice'],'text':j['text'],'source':digest,'phonemes':phon}
   if num%10==0 or num==1 or '-party' in key:
    print(num,key,round(len(x)/SR,2),'sec, elapsed',round(time.monotonic()-start,1),flush=True);save()
 finally:
  save()
 print('Complete',len(index['clips']),sum(x['duration'] for x in index['clips'].values()),flush=True)
if __name__=='__main__':build()

