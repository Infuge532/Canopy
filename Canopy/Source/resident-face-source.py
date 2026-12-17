"""Optional MakeHuman asset conversion. See assets/source-art/Residents/SOURCES.md.
Capture just the offsets for the exported adult head and its fitted attachments.
"""
from pathlib import Path
import hashlib
import json
import numpy as np

base=Path(__file__).parent
cache=base/'cache'
folder=base/'assets/source-art'/'Residents'
saved=np.load(folder/'anatomy.npz')
source=np.array([list(map(float,line.split()[1:])) for line in (cache/'resident-base.obj').read_text().splitlines() if line.startswith('v ')])
weights=json.loads((cache/'resident-default.mhw').read_text())['weights']
allweights=np.zeros(len(source));arms=np.zeros(len(source))
for label,rows in weights.items():
    idx,v=np.array(rows).T
    allweights[idx.astype(int)]+=v
    if label.startswith(('upperarm','lowerarm','wrist','finger','metacarpal')):arms[idx.astype(int)]+=v
mask=((source[:,1]>4.39)&(np.abs(source[:,0])<1.58))|((arms/allweights>.58)&(source[:,1]<4.57))
used=set()
body=False
for line in (cache/'resident-base.obj').read_text().splitlines():
    if line.startswith('g '):body=line.strip()=='g body'
    if body and line.startswith('f '):
        face=[int(i.split('/')[0])-1 for i in line.split()[1:]]
        if all(mask[face]):used.update(face)
idx=sorted(used)
assert len(idx)==len(saved['Resident_v'])
head=saved['Resident_w'][:,3]>.9999
transformed=source[idx]*[.107,.107,-.1]+[0,1.612-.107*7.284,.0565]
assert abs(transformed[head][:,[0,2,1]]-saved['Resident_v'][head]).max()<1e-5
paths=["expression/units/caucasian/eye-left-closure","expression/units/caucasian/eye-right-closure","expression/units/caucasian/eye-left-opened-up","expression/units/caucasian/eye-right-opened-up","expression/units/caucasian/eyebrows-right-down","expression/units/caucasian/eyebrows-left-down","expression/units/caucasian/eyebrows-right-inner-up","expression/units/caucasian/eyebrows-left-inner-up","expression/units/caucasian/eyebrows-left-up","expression/units/caucasian/eyebrows-right-up","expression/units/caucasian/mouth-open","expression/units/caucasian/mouth-corner-puller","expression/units/caucasian/mouth-depression","expression/units/caucasian/mouth-pursing","head/head-oval","head/head-square","head/head-round","head/head-age-incr","nose/nose-width1-incr","nose/nose-curve-convex","nose/nose-scale-vert-incr","chin/chin-width-incr","chin/chin-prominent-incr","chin/chin-height-incr","mouth/mouth-scale-horiz-incr","mouth/mouth-upperlip-volume-incr","mouth/mouth-lowerlip-volume-incr","cheek/l-cheek-volume-incr","cheek/r-cheek-volume-incr","asym/asym-brown-1-l","asym/asym-cheek-1-r"]
results={};manifest=[]
for rel in paths:
    name=rel.split('/')[-1]
    file=cache/'resident-targets'/(name+'.target')
    if 'explicitly released as CC0' not in file.read_text():raise ValueError(file)
    data=np.loadtxt(file)
    delta=np.zeros_like(source)
    delta[data[:,0].astype(int)]=data[:,[1,3,2]]*[.107,-.1,.107]
    results[name]=delta[idx].astype('f')
    manifest.append(hashlib.sha256(file.read_bytes()).hexdigest()+'  '+rel+'.target')
    print(name,len(data),len(np.flatnonzero(results[name].any(axis=1))))
# Fit the public-domain dental mesh from its barycentric attachment.
import zipfile
package=cache/'resident-sys.zip'
assert hashlib.sha256(package.read_bytes()).hexdigest()=='b542127a8e25547c7c29c19f2d1d2adb9a664c80396ecd694095dbc8028a0107'
with zipfile.ZipFile(package) as archive:
    template=archive.read('teeth/teeth_base/teeth_base.obj').decode()
    mapping=archive.read('teeth/teeth_base/teeth_base.mhclo').decode()
assert 'CC0' in template and 'CC0' in mapping
rows=[];scale=np.ones(3)
count=sum(line.startswith('v ') for line in template.splitlines())
for line in mapping.splitlines():
    row=line.split()
    if not row:continue
    if row[0].endswith('_scale'):
        axis='xyz'.index(row[0][0])
        scale[axis]=abs(source[int(row[1]),axis]-source[int(row[2]),axis])/float(row[3])
    if len(row)==9 and row[0].isdigit():rows.append([float(i) for i in row])
    if len(rows)==count:break
vals=np.array(rows)
assert len(vals)==count
pts=(source[vals[:,:3].astype(int)]*vals[:,3:6,None]).sum(1)+vals[:,6:]*scale
pts=pts[:,[0,2,1]]*[.107,-.1,.107]+[0,.0565,1.612-.107*7.284]
polys=[[int(q.split('/')[0])-1 for q in line.split()[1:]] for line in template.splitlines() if line.startswith('f ')]
print('teeth',pts.min(0),pts.max(0),len(pts))
# Only the front visible teeth are needed at conversational camera distances.
active=[poly for poly in polys if pts[poly,1].min()<-.078 and abs(pts[poly,0]).min()<.024]
indices,flat=np.unique(np.concatenate(active),return_inverse=True)
results['mouth-v']=pts[indices].astype('f')
results['mouth-idx']=flat.astype('H')
results['mouth-n']=np.array(list(map(len,active)),dtype='B')
np.savez_compressed(folder/'Expression.npz',**results)
(folder/'expression-sha256.txt').write_text('\n'.join(manifest)+'\n',encoding='utf8')
