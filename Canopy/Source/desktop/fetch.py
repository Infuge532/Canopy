# Download the Electron archives needed by desktop/bundle.py and verify each.
import hashlib,sys,urllib.request,shutil
from pathlib import Path
folder=Path('cache')
checks=(folder/'SHASUMS256.txt').read_text()
targets={'windows':['win32-x64'],'mac':['darwin-x64','darwin-arm64']}
def valid(path,name):
    if not path.is_file():return False
    with path.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()+' *'+name in checks
for arg in sys.argv[1:] or ['windows','mac']:
    for target in targets[arg]:
        name='electron-v45.7.0-'+target+'.zip'
        path=folder/name
        if valid(path,name):continue
        if path.exists():raise RuntimeError('Existing archive failed checksum, move it aside first: '+name)
        tmp=folder/(name+'.part')
        url='https://github.com/electron/electron/releases/download/v45.7.0/'+name
        with urllib.request.urlopen(url,timeout=180) as response,tmp.open('wb') as fp:
            shutil.copyfileobj(response,fp)
        if not valid(tmp,name):raise RuntimeError('Checksum mismatch: '+name)
        tmp.replace(path)
        print('Verified',name)
