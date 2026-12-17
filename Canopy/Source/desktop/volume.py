"""Read-only deployment disk. HFS+ layouts per Apple TN1150.
A single UDIF partition contains ordinary data forks and POSIX symlinks.
"""
import os, time, stat, uuid, unicodedata, tempfile, zlib, plistlib, struct
from pathlib import PurePosixPath as Posix
B=4096
def p(fmt,*a):return struct.pack('>'+fmt,*a)
def blocks(n):return (n+B-1)//B
def bits(n):return b'\xff'*(n//8)+(bytes([256-(256>>(n%8))]) if n%8 else b'')
def string(name):
    data=unicodedata.normalize('NFD',name).encode('utf-16-be')
    return p('H',len(data)//2)+data
def key(parent,name):
    k=p('I',parent)+string(name)
    return p('H',len(k))+k
def fork(start,length):
    return p('QIIII',length,0,blocks(length),start if length else 0,blocks(length))+bytes(56)
def node(kind,height,items,prev=0,nxt=0):
    buf=p('IIbBHH',nxt,prev,kind,height,len(items),0)
    offs=[len(buf)]
    for rec in items:
        buf+=rec
        offs.append(len(buf))
    offsets=p(str(len(offs))+'H',*reversed(offs))
    assert len(buf)+len(offsets)<=B
    return buf.ljust(B-len(offsets),b'\0')+offsets
def tree(records):
    # Nodes within each level are sorted by catalog key, with bidirectional links.
    nodes=[];level=0;leaves=0;order=records
    while order:
        groups=[];used=16
        for k,v in order:
            size=len(k)+len(v)+2
            if used+size>B or not groups:groups.append([]);used=16
            groups[-1].append((k,v));used+=size
        level+=1
        if level==1:leaves=len(groups)
        order=[]
        for i,items in enumerate(groups):
            pos=len(nodes)+1
            nodes.append(node(-1 if level==1 else 0,level,[k+v for k,v in items],pos-1 if i else 0,pos+1 if i+1<len(groups) else 0))
            order.append((items[0][0],p('I',pos)))
        if len(groups)==1:break
    total=len(nodes)+1
    header=p('HIIIIHHIIHIBBI',level,len(nodes),len(records),int(bool(leaves)),leaves,B,516 if records else 10,total,0,0,B*8,0,0xcf if records else 0,6 if records else 2)+bytes(64)
    assert len(header)==106
    return node(1,0,[header,bytes(128),bits(total).ljust(B-256,b'\0')])+b''.join(nodes)
class Volume:
    def __init__(self,title):
        self.files={'':[2,1,title,0o40755,0,None]}
        self.storage=tempfile.TemporaryFile()
        self.storage.write(bytes(B))
        self.title=title
    def add(self,full,data=None,mode=0o100644):
        if full in self.files:
            assert data is None
            return
        path=Posix(full)
        assert not path.is_absolute() and '..' not in path.parts
        par=str(path.parent) if len(path.parts)>1 else ''
        if par not in self.files:self.add(par)
        self.files[par][4]+=1
        if data is None:mode=0o40755
        elif stat.S_ISLNK(mode):mode=0o120755
        else:mode=0o100755 if mode&0o111 else 0o100644
        f=self.store(data) if data is not None else None
        self.files[full]=[len(self.files)+15,self.files[par][0],path.name,mode,0,f]
    def store(self,data):
        start=self.storage.tell()//B
        self.storage.write(data)
        self.storage.write(bytes(-len(data)%B))
        return fork(start,len(data))
    def save(self,dest):
        stamp=int(time.time())+2082844800
        records={};folders=0
        for idx,par,name,mode,count,f in self.files.values():
            directory=stat.S_ISDIR(mode)
            folders+=int(directory)
            # Metadata followed by Finder fields, data fork and resource fork.
            record=p('HHII5I',1 if directory else 2,2,count,idx,*([stamp]*5))
            record+=p('IIBBHI',0,0,0,0,mode,0)
            record+=(b'slnkrhap' if stat.S_ISLNK(mode) else bytes(8))+bytes(32)
            if not directory:record+=f+bytes(80)
            assert len(record)==(88 if directory else 248)
            records[par,name]=(key(par,name),record)
            records[idx,'']=(key(idx,''),p('HHI',3 if directory else 4,0,par)+string(name))
        catalog=self.store(tree([records[k] for k in sorted(records,key=lambda a:(a[0],a[1].lower()))]))
        extents=self.store(tree([]))
        used=self.storage.tell()//B
        total=used+512
        bitmap=bytearray(blocks((total+7)//8)*B)
        allocated=used+len(bitmap)//B
        occupied=bits(allocated);bitmap[:len(occupied)]=occupied
        bitmap[(total-1)//8]|=128>>((total-1)%8)
        allocation=self.store(bitmap)
        vol=p('2sHI4sI4I2I6I2I','H+'.encode(),4,0x100,b'10.0',0,stamp,stamp,0,stamp,len(self.files)-folders,folders-1,B,total,total-allocated-1,allocated,B*8,B*8,16+len(self.files),1)
        vol+=p('Q',1)+bytes(24)+os.urandom(8)+allocation+extents+catalog+bytes(160)
        assert len(vol)==512
        self.storage.truncate(total*B)
        for offset in (1024,total*B-1024):
            self.storage.seek(offset);self.storage.write(vol)
        self.storage.seek(0)
        with open(dest,'wb') as out:compress(self.storage,total*B,out,self.title)
        self.storage.close()
        print('HFS+ volume',total*B,len(self.files),'items',flush=True)
def crc(v):return p('III',2,32,v)+bytes(124)
def compress(src,size,out,title):
    chunk=1024*512;rawcrc=zipcrc=0;runs=[]
    for offset in range(0,size,chunk):
        buf=src.read(chunk)
        code=zlib.compress(buf,4)
        kind=0x80000005
        if len(code)>=len(buf):code=buf;kind=1
        runs.append(p('II4Q',kind,0,offset//512,len(buf)//512,out.tell(),len(code)))
        rawcrc=zlib.crc32(buf,rawcrc);zipcrc=zlib.crc32(code,zipcrc)
        out.write(code)
    n=out.tell()
    runs.append(p('II4Q',0xffffffff,0,size//512,0,n,0))
    table=p('4sI3QII',b'mish',1,0,size//512,0,chunk//512+8,0)+bytes(24)+crc(rawcrc)+p('I',len(runs))+b''.join(runs)
    label=title+' (Apple_HFS : 0)'
    xml=plistlib.dumps({'resource-fork':{'blkx':[{'Attributes':'0x0050','Data':table,'ID':'0','Name':label,'CFName':label}]}})
    out.write(xml)
    footer=p('4sIII5QII',b'koly',4,512,1,0,0,n,0,0,1,1)+uuid.uuid4().bytes+crc(zipcrc)
    footer+=p('QQ',n,len(xml))+bytes(120)+crc(zlib.crc32(p('I',rawcrc)))+p('IQ',2,size//512)+bytes(12)
    assert len(footer)==512
    out.write(footer)
