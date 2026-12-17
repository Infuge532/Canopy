import subprocess, struct, plistlib, zipfile, hashlib, sys, os
from pathlib import Path
from bundle import runtime,appfiles,dist,version
mac=Path(dist/f'Canopy-{version}-Mac-Universal.dmg')
def readfile(name):
    return subprocess.check_output(['cache/reader/7z.exe','x','-so',mac,'Canopy\\Canopy.app\\Contents\\'+name.replace('/','\\')])
info=plistlib.loads(readfile('Info.plist'))
assert info['CFBundleName']=='Canopy'
assert info['CFBundleVersion']==info['CFBundleShortVersionString']==version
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
