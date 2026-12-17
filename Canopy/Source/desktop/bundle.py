"""Build from Canopy/Source using publisher-verified Electron distributions."""
import os, sys, zipfile, hashlib, struct, stat, time, plistlib, io, json
from pathlib import Path
from PIL import Image
from struct import pack
root=Path('desktop')
appfiles={n:(root/n).read_bytes().removeprefix(b'\xef\xbb\xbf') for n in (
    'icon.png','main.cjs','preload.cjs','updater.cjs','update-public.pem','package.json')}
version=json.loads(appfiles['package.json'])['version']
appfiles['Canopy.html']=Path(os.environ.get('CANOPY_HTML','../Canopy.html')).read_bytes()
# CANOPY_DIST picks the output folder (default: the project root, as before).
dist=Path(os.environ.get('CANOPY_DIST','..'))
dist.mkdir(parents=True,exist_ok=True)
def runtime(osname):
    path=Path('cache/electron-v45.7.0-'+osname+'.zip')
    digest=hashlib.file_digest(path.open('rb'),'sha256').hexdigest()
    assert digest+' *'+path.name in Path('cache/SHASUMS256.txt').read_text()
    return zipfile.ZipFile(path)
def windows():
    out=dist/'Canopy Windows'
    out.mkdir(exist_ok=True)
    if Path('cache/electron-v45.7.0-win32-x64.zip').exists():
        src=runtime('win32-x64')
        for f in src.infolist():
            if f.filename in ('resources/default_app.asar','electron.exe'):continue
            src.extract(f,out)
        (out/'Canopy.exe').write_bytes(src.read('electron.exe'))
    else:
        # Reuse the Electron runtime from the previously staged folder (same v45.7.0) when the archive is absent.
        staged=Path('../Canopy Windows')
        assert (staged/'Canopy.exe').is_file(),'Run desktop/fetch.py windows first.'
        import shutil
        if out.resolve()!=staged.resolve():
            for f in staged.rglob('*'):
                rel=f.relative_to(staged)
                if f.is_dir() or rel.parts[:2]==('resources','app'):continue
                (out/rel).parent.mkdir(parents=True,exist_ok=True)
                shutil.copy2(f,out/rel)
    folder=out/'resources/app'
    folder.mkdir(parents=True,exist_ok=True)
    for n,v in appfiles.items():(folder/n).write_bytes(v)
    (out/'Start here.txt').write_text(f'Canopy {version}. Close any older Canopy window first. Extract the full folder and start the Canopy application inside it. Check the version on the lobby. The leftmost slot is Combat. Press 0 or Numpad 0 to switch. Esc pauses and F11 toggles fullscreen.')
    print('Windows staged',flush=True)
def archive():
    out=dist/'Canopy Windows'
    target=dist/('Canopy-'+version+'-Windows-x64.zip')
    folder=f'Canopy {version}'
    with zipfile.ZipFile(target,'w',zipfile.ZIP_DEFLATED,compresslevel=3) as dest:
        for f in sorted(out.rglob('*')):
            if not f.is_file():continue
            rel=f.relative_to(out).as_posix()
            if rel=='Canopy.exe':rel=f'Canopy {version}.exe'
            dest.write(f,folder+'/'+rel)
    with zipfile.ZipFile(target) as z:
        assert z.testzip() is None
        assert z.read(folder+'/resources/app/Canopy.html')==appfiles['Canopy.html']
        assert z.read(folder+f'/Canopy {version}.exe')==(out/'Canopy.exe').read_bytes()
        print('Windows ZIP verified',len(z.namelist()))
def universal(a,b):
    # Preserve each Mach-O slice unchanged and align it to 16 KiB.
    data=bytearray(16384)
    data[:8]=pack('>II',0xcafebabe,2)
    for i,v in enumerate((a,b)):
        assert v[:4]==b'\xcf\xfa\xed\xfe'
        cpu,sub=struct.unpack_from('<II',v,4)
        assert cpu==(0x1000007,0x100000c)[i]
        data[8+i*20:28+i*20]=pack('>5I',cpu,sub,len(data),len(v),14)
        data.extend(v)
        data.extend(bytes(-len(data)%16384))
    return data
def mac():
    from volume import Volume
    vol=Volume('Canopy')
    x=runtime('darwin-x64'); a=runtime('darwin-arm64')
    names=set(x.namelist())|set(a.namelist())
    prefix='Canopy.app/Contents/'
    binaries=0
    for n in sorted(names):
        if n.endswith('/') or n.endswith('/default_app.asar'):continue
        src=x if n in x.NameToInfo else a
        data=src.read(n)
        if n in x.NameToInfo and n in a.NameToInfo and x.getinfo(n).CRC!=a.getinfo(n).CRC:
            data=universal(data,a.read(n));binaries+=1
        mode=src.getinfo(n).external_attr>>16
        dest=n.replace('Electron.app/', 'Canopy.app/',1)
        if dest==prefix+'Info.plist':
            info=plistlib.loads(data)
            info.update(CFBundleDisplayName='Canopy',CFBundleIdentifier='com.canopy.jungle',CFBundleName='Canopy',CFBundleVersion=version,CFBundleShortVersionString=version,LSApplicationCategoryType='public.app-category.games')
            info.pop('ElectronAsarIntegrity',None)
            data=plistlib.dumps(info)
        if dest==prefix+'Resources/electron.icns':
            icon=io.BytesIO()
            Image.open(root/'icon.png').save(icon,format='ICNS')
            data=icon.getvalue()
        if not dest.startswith('Canopy.app/'):dest=prefix+'Resources/'+dest
        vol.add(dest,data,mode)
    for n,v in appfiles.items():vol.add(prefix+'Resources/app/'+n,v)
    vol.add('Applications',b'/Applications',0o120755)
    vol.add('Start here.txt',b'Drag Canopy into Applications to install. Requires macOS 13 or later on Apple silicon or Intel. The app is not notarized. Press Control to crouch. Open Settings for health, graphics and NPC difficulty.')
    print('Universal binaries',binaries,flush=True)
    vol.save(str(dist/('Canopy-'+version+'-Mac-Universal.dmg')))
if __name__=='__main__':
    for action in sys.argv[1:]:{'windows':windows,'archive':archive,'mac':mac}[action]()
