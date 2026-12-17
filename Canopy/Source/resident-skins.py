"""Extract the ten CC0 material sources and UV data into the local build cache.
This reads only the asset records in the pinned MakeHuman system pack.
The game ships just the surface regions on the fitted, clothed characters.
"""
from pathlib import Path
import numpy as np
import zipfile, hashlib, json
root=Path(__file__).resolve().parent
out=root/'assets/source-art/Residents'
tmp=root/'cache'/'portrait-sources'
tmp.mkdir(parents=True,exist_ok=True)
archive=root/'cache/resident-sys.zip'
checksum='b542127a8e25547c7c29c19f2d1d2adb9a664c80396ecd694095dbc8028a0107'
assert hashlib.sha256(archive.read_bytes()).hexdigest()==checksum
record=[
 ('Lina','middleage_asian_female'),
 ('Teo','middleage_asian_male'),
 ('Mara','young_caucasian_female2'),
 ('Ivo','middleage_african_male'),
 ('Sel','old_asian_male'),
 ('Ner','middleage_caucasian_male'),
 ('Kira','young_african_female'),
 ('Ari','young_asian_male'),
 ('Jo','middleage_african_female'),
 ('Nico','old_caucasian_male')]
assets=[]
with zipfile.ZipFile(archive) as z:
 for name,key in record:
  def find(ext):return next(n for n in z.namelist() if n.startswith('skins/'+key+'/') and n.endswith(ext))
  assert b'explicitly released as CC0' in z.read(find('.mhmat'))
  src=find('.png')
  data=z.read(src)
  (tmp/(name+'.png')).write_bytes(data)
  assets.append(dict(name=name,source=src,sha256=hashlib.sha256(data).hexdigest()))
d=np.load(out/'anatomy.npz')
index=d['Resident_f']
uv=d['Resident_uv']
xyz=d['Resident_v'][index]
np.column_stack((uv,xyz)).astype('<f4').tofile(tmp/'surface.bin')
d['Resident_n'].astype('uint8').tofile(tmp/'loops.bin')
(tmp/'inputs.json').write_text(json.dumps(assets,indent=1),encoding='utf8')
print('Verified',len(assets),'CC0 skin maps and',len(index),'face corners.')
