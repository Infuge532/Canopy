"""Check the UDIF container and the HFS+ catalog written by volume.py."""
import struct, plistlib, zlib, tempfile, mmap, hashlib
from pathlib import Path
from bundle import runtime,appfiles,dist,version
import os
mac=Path(os.environ.get('CANOPY_DMG',dist/f'Canopy-{version}-Mac-Universal.dmg'))
def num(buf,pos,fmt='I'):
    return struct.unpack_from('>'+fmt,buf,pos)[0]
tmp=tempfile.TemporaryFile()
with mac.open('rb') as f:
    f.seek(-512,2)
    footer=f.read()
    assert footer[:4]==b'koly'
    f.seek(num(footer,216,'Q'))
    meta=plistlib.loads(f.read(num(footer,224,'Q')))
    tbl=meta['resource-fork']['blkx'][0]['Data']
    digest=compressed=0
    for pos in range(204,len(tbl),40):
        typ,_,sector,count,offset,size=struct.unpack_from('>II4Q',tbl,pos)
        if typ==0xffffffff:break
        assert sector*512==tmp.tell()
        f.seek(offset);data=f.read(size)
        compressed=zlib.crc32(data,compressed)
        raw=zlib.decompress(data) if typ==0x80000005 else data
        assert len(raw)==512*count
        digest=zlib.crc32(raw,digest);tmp.write(raw)
    assert digest==num(tbl,72) and compressed==num(footer,88)
tmp.flush()
disk=mmap.mmap(tmp.fileno(),0,access=mmap.ACCESS_READ)
assert disk[1024:1026]==b'H+'
cat=1024+272
start=num(disk,cat+16)*4096
size=num(disk,cat,'Q')
folders={1:''};files={}
for base in range(start+4096,start+size,4096):
    if disk[base+8]!=255:continue
    for i in range(num(disk,base+10,'H')):
        off=base+num(disk,base+4096-2*(i+1),'H')
        parent=num(disk,off+2)
        rec=off+2+num(disk,off,'H')
        kind=num(disk,rec,'H')
        if kind not in (1,2):continue
        name=disk[off+8:rec].decode('utf-16-be')
        path=folders[parent]+'/'+name
        if kind==1:folders[num(disk,rec+8)]=path
        else:files[path]=(num(disk,rec+104)*4096,num(disk,rec+88,'Q'))
def readfile(name):
    start,size=files['/Canopy/Canopy.app/Contents/'+name]
    return disk[start:start+size]

info=plistlib.loads(readfile('Info.plist'))
assert info['CFBundleName']=='Canopy'
print(info['CFBundleIdentifier'],info['LSMinimumSystemVersion'],flush=True)
for n,v in appfiles.items():
    assert readfile('Resources/app/'+n)==v,n
x,a=runtime('darwin-x64'),runtime('darwin-arm64')
count=0
for n in x.namelist():
    if n not in a.NameToInfo or x.getinfo(n).CRC==a.getinfo(n).CRC:continue
    data=readfile(n.split('Contents/',1)[1])
    assert struct.unpack_from('>II',data)==(0xcafebabe,2)
    for i,source in enumerate([x,a]):
        cpu,sub,off,size,align=struct.unpack_from('>5I',data,8+i*20)
        assert cpu==(0x1000007,0x100000c)[i] and off%(2**align)==0
        assert memoryview(data)[off:off+size]==source.read(n),n
    del data
    count+=1
print('Verified',count,'dual-architecture binaries and game content in DMG')
assert count==14
for f in [mac,Path(dist/f'Canopy-{version}-Windows-x64.zip')]:
    print(f.name,hashlib.file_digest(f.open('rb'),'sha256').hexdigest())

