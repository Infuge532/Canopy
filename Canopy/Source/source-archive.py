"""Run after a production build and checkpoint in Canopy/Source."""
from pathlib import Path
import subprocess,zipfile,json,hashlib,sys,tempfile,os
here=Path(__file__).resolve().parent
root=here.parents[1]
version=json.loads((here/'package.json').read_text())['version']
out=Path(os.environ.get('CANOPY_DIST',here.parent))/f'Canopy-{version}-Source.zip'
files=subprocess.check_output(['git','ls-files','-z'],cwd=root).decode().split('\0')
with zipfile.ZipFile(out,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=4) as z:
    for rel in files:
        if rel.endswith('-Review.html') or not rel or '__pycache__' in rel or (rel.startswith('.') and rel!='.gitignore') or rel.endswith('.pyc'):continue
        path=root/rel
        assert path.is_file() and not path.is_symlink(),rel
        z.write(path,rel)
print(out.name,out.stat().st_size,flush=True)
with tempfile.TemporaryDirectory(dir=here/'Checks') as tmp,zipfile.ZipFile(out) as z:
    z.extractall(tmp)
    cwd=Path(tmp)/'Canopy/Source'
    subprocess.run(['node','build.cjs'],cwd=cwd,check=True)
    subprocess.run(['node','verify-build.cjs'],cwd=cwd,check=True)
    assert (cwd.parent/'Canopy.html').read_bytes()==(here.parent/'Canopy.html').read_bytes()
