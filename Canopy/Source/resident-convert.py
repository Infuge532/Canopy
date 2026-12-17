"""Convert the optional, verified CC0 MakeHuman archive to Canopy's skinned mesh source.
This is an offline art preparation step. Regenerating villager.blend uses only the included output.
"""
from pathlib import Path
import numpy as np, json, zipfile, hashlib
import bpy
from mathutils import Vector
root=Path(__file__).parent
cache=root/'cache'
out=root/'assets/source-art/Residents'
out.mkdir(parents=True,exist_ok=True)
system=cache/'resident-sys.zip'
obj=cache/'resident-base.obj'
assert hashlib.sha256(system.read_bytes()).hexdigest()=='b542127a8e25547c7c29c19f2d1d2adb9a664c80396ecd694095dbc8028a0107'
assert hashlib.sha256(obj.read_bytes()).hexdigest()=='8e761e6624b8f54536409135d1636da63b32486a90d4897f84e121d144f6fb4c'
z=zipfile.ZipFile(system)
def parse(text,body=False):
 pts=[];uv=[];faces=[];vt=[];g=''
 for row in text.splitlines():
  if row.startswith('v '):pts.append([float(i) for i in row.split()[1:4]])
  if row.startswith('vt '):uv.append([float(i) for i in row.split()[1:3]])
  if row.startswith('g '):g=row[2:].strip()
  if row.startswith('f ') and (not body or g=='body'):
   f=[tuple(int(v)-1 for v in i.split('/')[:2]) for i in row.split()[1:]]
   faces.append([v[0] for v in f]);vt.append([v[1] for v in f])
 return np.array(pts),np.array(uv),faces,vt
p,uv,f,vt=parse(obj.read_text(),True)
source=json.loads((cache/'resident-default.mhw').read_text())
assert source['license']=='CC0'
bones=['Pelvis','Chest','Neck','Head','ArmL','ElbowL','HandL','ThighL','ShinL','FootL','ArmR','ElbowR','HandR','ThighR','ShinR','FootR']
def remap(name):
 side='R' if name.endswith('.L') else 'L'
 for key,label in [('upperarm','Arm'),('lowerarm','Elbow'),('metacarpal','Hand'),('finger','Hand'),('wrist','Hand'),('upperleg','Thigh'),('lowerleg','Shin'),('foot','Foot'),('toe','Foot')]:
  if name.startswith(key):return label+side
 if name.startswith(('pelvis','root','spine04','spine05')):return 'Pelvis'
 if name.startswith(('spine','breast','clavicle','shoulder')):return 'Chest'
 if name.startswith('neck'):return 'Neck'
 return 'Head'
w=np.zeros((len(p),16))
for k,rows in source['weights'].items():
 d=np.array(rows);w[d[:,0].astype(int),bones.index(remap(k))]+=d[:,1]
w/=w.sum(1,keepdims=True)
def bind(q,b):
 # Adapt each source joint segment into Canopy rest space. Keep human limb width
 # while matching the 16-bone rig's segment lengths exactly.
 x,y,z=q.T
 result=np.array([x*.1025,.866+.1*y,.104*(z-.23)]).T*b[:,:3].sum(1,keepdims=True)
 result+=np.array([x*.107,1.612+.107*(y-7.284),.1*(z-.565)]).T*b[:,3:4]
 for j,s in enumerate((-1,1)):
  def point(a):
   v=np.array(a);v[0]*=s;return v
  def align(i,A,B,a,c,r):
   A,B,a,c=map(point,(A,B,a,c))
   u,v=B-A,c-a
   scale=np.linalg.norm(v)/np.linalg.norm(u)
   m=np.array(Vector(u).rotation_difference(Vector(v)).to_matrix())
   q1=(q-A)@m.T
   q1+=np.outer(q1@v,v)*((scale/r-1)/np.dot(v,v))
   return (q1*r+a)*b[:,4+6*j+i:5+6*j+i]
  shoulder,elbow,wrist=(1.677,5.246,.146),(3.129,3.493,.132),(4.312,2.452,1.757)
  S,E,W=(.19,1.386,0),(.245,1.093,0),(.257,.846,.057)
  result+=align(0,shoulder,elbow,S,E,.105)
  result+=align(1,elbow,wrist,E,W,.108)
  result+=align(2,wrist,(4.784,1.303,3.015),W,(.259,.678,.087),.101)
  knee=(1.581,-3.695,.32);ankle=(2.196,-7.448,-.009)
  K=(.108,.481,.023);A=(.108,.103,0)
  result+=align(3,(1.104,.486,.123),knee,(.095,.903,0),K,.106)
  result+=align(4,knee,ankle,K,A,.106)
  result+=align(5,ankle,(2.198,-8.026,2.031),A,(.108,.044,.186),.104)
 return result[:,[0,2,1]]*np.array([1,-1,1])
parts={}
def store(label,points,weights,uvs,faces,tx,mask=None,morphs={}):
 use=[i for i,face in enumerate(faces) if mask is None or all(mask[face])]
 vi=np.concatenate([faces[i] for i in use]);ti=np.concatenate([tx[i] for i in use])
 keep,remap=np.unique(vi,return_inverse=True)
 assert len(vi)==len(ti)
 mapped=bind(points,weights)[keep]
 vals={'v':mapped.astype('f'),'f':remap.astype('H'),'n':np.array([len(faces[i]) for i in use],dtype='B'),'uv':uvs[ti].astype('f'),'w':weights[keep].astype('f')}
 for name,d in morphs.items():vals[name]=(bind(points+d,weights)[keep]-mapped).astype('f')
 for k,v in vals.items():parts[label+'_'+k]=v
 print(label,len(keep),len(use),mapped.min(0).round(3),mapped.max(0).round(3))
 return vals
# Trim unused skin. Keep the collar opening, forearms and hands beneath the sleeves.
mask=((p[:,1]>4.39)&(np.abs(p[:,0])<1.58))|((w[:,[4,5,6,10,11,12]].sum(1)>.58)&(p[:,1]<4.57))
morphs={}
for name,file in [('A','african-female-young'),('B','asian-male-young'),('C','caucasian-male-old'),('D','caucasian-female-young')]:
 data=np.loadtxt(cache/('resident-'+file+'.target'))
 d=np.zeros_like(p)
 d[data[:,0].astype(int)]=data[:,1:]
 # Anchor each profile at the eye sockets to keep lash, eye and hair fit.
 delta=d[13606:13622].mean(0)
 falloff=np.clip((p[:,1]-5.75)/.72,0,1)*np.clip((8.46-p[:,1])/.93,0,1)*np.clip((p[:,2]-.25)/.51,0,1)
 morphs[name]=(d-delta)*falloff[:,None]*.63
skin=store('Resident',p,w,uv,f,vt,mask,morphs)
(cache/'resident-uv.json').write_text(json.dumps([skin['n'].tolist(),skin['uv'].tolist()]))
for i,variant in enumerate(['middleage_asian_female','middleage_african_male','young_african_female','middleage_caucasian_male']):
 name=next(s for s in z.namelist() if s.startswith('skins/'+variant+'/') and s.endswith('.png'))
 (cache/f'resident-skin{i}.png').write_bytes(z.read(name))
items={'Iris':'eyes/high-poly','CloseDetail':'eyebrows/eyebrow005','Lashes':'eyelashes/eyelashes01',
 'Crop':'hair/short04','Twist':'hair/short01','Wave':'hair/short03','Pony':'hair/ponytail01',
 'Linen':'clothes/male_casualsuit01','Stripe':'clothes/male_casualsuit03','Cotton':'clothes/male_casualsuit06','Shoes':'clothes/shoes01'}
meta={}
for label,prefix in items.items():
 files=[n for n in z.namelist() if n.startswith(prefix+'/')]
 raw=z.read(next(n for n in files if n.endswith('.obj'))).decode()
 assert 'CC0' in raw,prefix
 attachment=z.read(next(n for n in files if n.endswith('.mhclo'))).decode()
 assert 'CC0' in attachment
 pt,v,a,t=parse(raw)
 lines=[];scale=np.ones(3)
 for line in attachment.splitlines():
  fields=line.split()
  if not fields:continue
  if fields[0].endswith('_scale'):
   axis='xyz'.index(fields[0][0])
   scale[axis]=abs(p[int(fields[1]),axis]-p[int(fields[2]),axis])/float(fields[3])
  if len(fields)==1 and fields[0].isdigit():lines.append([int(fields[0]),0,0,1,0,0,0,0,0])
  if len(fields)==9 and fields[0].isdigit():lines.append([float(i) for i in fields])
  if len(lines)==len(pt):break
 assert len(lines)==len(pt),(label,len(lines),len(pt))
 d=np.array(lines);ids=d[:,:3].astype(int);b=d[:,3:6,None]
 pts=(p[ids]*b).sum(1)+d[:,6:9]*scale
 weights=(w[ids]*b).sum(1)
 weights=np.maximum(weights,0);weights/=weights.sum(1,keepdims=True)
 if prefix.startswith(('eyes/','hair/','eyebrows/','eyelashes/')):
  weights[:]=0;weights[:,3]=1
  if prefix.startswith('hair/'):pts=(pts-[0,7.36,.51])*1.021+[0,7.36,.51]
 elif label!='Shoes':
  pts[:,2]=(pts[:,2]-.2)*1.046+.2
 # Keep the textured inner eye. The stock front cornea expects a separate
 # transparency shader and would be an opaque black shell in an RGB atlas.
 use=(np.arange(len(pts))//266)%2==1 if label=='Iris' else None
 store(label,pts,weights,v,a,t,use)
 images=[i for i in files if i.endswith('.png')]
 diffuse='eyes/materials/brown_eye.png' if label=='Iris' else next(i for i in images if 'normal' not in i and '_ao' not in i)
 (cache/('resident-'+label+'.png')).write_bytes(z.read(diffuse))
 for i in images:
  if 'normal' in i or '_ao' in i:
   (cache/('resident-'+label+'-'+('normal' if 'normal' in i else 'ao')+'.png')).write_bytes(z.read(i))
 meta[label]=prefix
np.savez_compressed(out/'anatomy.npz',**parts)
print('Source size', (out/'anatomy.npz').stat().st_size)
