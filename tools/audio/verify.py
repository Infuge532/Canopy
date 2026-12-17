"""Zero dependency local coverage, clip structure and expressive timing checks."""
from pathlib import Path
import json,math,struct,sys,hashlib
root=Path(__file__).resolve().parents[2]
folder=root/'data/dialogue'
def read(p):return json.loads(p.read_text(encoding='utf-8-sig'))
index=read(folder/'mission01.json')
mission=read(root/'data/missions/01-bamboo/dialogue.json')
fps=index['fps']
sr=index['sampleRate']
assert sr==24000 and fps==30
partial='--partial' in sys.argv
decode='--decode' in sys.argv
if decode:
 sys.path.insert(0,str(root/'Canopy/Source/cache/voicepack'))
 import soundfile as sf,numpy as np
lines=index['lines'];clips=index['clips']
expected=set()
durations=[];names=set();digests=set();slots=0;parties=0;playerLines=0
def refs(ids,spoken):
 for key in ids:
  expected.add(key)
  if partial and key not in clips:continue
  assert clips[key]['text']==spoken,(key,spoken)
for section,rows in mission.items():
 for i,r in enumerate(rows):
  id=r['id'];line=lines[id]
  assert all(r.get(k)==line.get(k) for k in ('speaker','text','subtitle','emotion')),id
  assert line['audio'] and line['viseme']
  player='playerTurn' in r or r.get('chorus',False)
  if player:playerLines+=1
  for mode in r['squadSize']:
   text=r.get(mode,r['text'])
   if not text:continue
   ids=line['takes'][mode];slots+=len(ids)
   assert len(ids)==(10 if player else 1)
   refs(ids,text)
   if player:
    for n,key in enumerate(ids):
     if not partial or key in clips:assert clips[key]['voice']=='player'+str(n)
   if 'at' in r and i+1<len(rows) and 'at' in rows[i+1]:
    available=rows[i+1]['at']-r['at']
    for key in ids:
     if key in clips:assert clips[key]['duration']<available,(key,available)
  if not partial:
   assert (folder/line['audio']).exists() and (folder/line['viseme']).exists()
   if section=='orders' and r['chapter'] in [2,3,4,5]:
    assert set(line['parties'])=={str(x) for x in range(4,11)}
  for key in line.get('parties',{}).values():expected.add(key);parties+=1
def ogg(filename):
 data=filename.read_bytes()
 sig=hashlib.sha256(data).digest()
 assert sig not in digests,filename
 digests.add(sig)
 offset=0;seq=0;sample=0
 while offset<len(data):
  assert data[offset:offset+4]==b'OggS'
  flags=data[offset+5];sample=struct.unpack_from('<Q',data,offset+6)[0]
  assert seq==struct.unpack_from('<I',data,offset+18)[0]
  n=data[offset+26];sizes=data[offset+27:offset+27+n]
  payload=offset+27+n
  if seq==0:
   assert data[payload:payload+7]==b'\x01vorbis'
   assert data[payload+11]==1 and struct.unpack_from('<I',data,payload+12)[0]==sr
  offset=payload+sum(sizes);seq+=1
 assert offset==len(data) and flags&4 and seq>2 and sample>0
 return sample
for key,r in clips.items():
 audio=folder/r['audio'];lip=folder/r['viseme']
 frames=read(lip);size=ogg(audio)
 assert abs(size/sr-r['duration'])<.0001 and len(frames)==math.ceil(size/(sr/fps)),key
 assert all(len(f)==3 and all(0<=v<=1 for v in f) for f in frames),key
 assert frames[-1]==[0]*3 and max(f[0] for f in frames)>.025,key
 assert len(r['phonemes'])>0,key
 if decode:
  data,rate=sf.read(audio)
  assert len(data)==size and rate==sr and np.isfinite(data).all() and np.max(np.abs(data))>.06 and np.std(data)>.006,key
 durations.append(size/sr);names.add(r['voice'])
if not partial:
 assert set(clips)==expected
 assert len(list((folder/'voices').glob('*.ogg')))==len(clips)==len(list((folder/'visemes').glob('*.json')))
print(json.dumps(dict(lines=len(lines),slots=slots,casts=len(names),playerLines=playerLines,expanded=parties,japanese=len(mission['japanese']),clips=len(clips),minutes=round(sum(durations)/60,3),decoded=decode,complete=not partial),indent=1))

