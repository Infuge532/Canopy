"""Build Canopy's original sewn garment additions with Blender / bpy.
Run from Source with cache/blender/python.exe costume-build.py.
Coordinates in the authoring functions are millimetres in Canopy rest space.
This script has no file, texture, or network dependency on third-party designs.
"""
import base64
import json
import math
import struct
from pathlib import Path
import bpy
import bmesh
from mathutils import Matrix, Vector, Euler

vertices = bytearray()
indices = []
bones = ["Spine2","Spine1","Hips","LeftUpLeg","RightUpLeg","LeftArm","RightArm","Head"]
parts = 0

def export(bm, bone, tone, transform):
    global parts
    parts += 1
    bmesh.ops.transform(bm, matrix=transform, verts=list(bm.verts))
    # Small correlated folds displace matching layers together, including
    # their hems. Leave hardware silhouettes rigid.
    if tone != 4:
        for v in bm.verts:
            x,y,z = v.co
            v.co.z += 1.33*math.sin(y*.103+x*.047)+.72*math.sin(x*.167+y*.02)
            v.co.y += 1.13*math.sin(z*.121+x*.088)
            v.co.x += .79*math.sin(y*.172-z*.056)
    bmesh.ops.triangulate(bm, faces=list(bm.faces))
    bm.normal_update()
    bm.verts.index_update()
    base = len(vertices) // 12
    for v in bm.verts:
        q = tuple(round(f * 10) for f in v.co)
        normal = tuple(round(f * 127) for f in v.normal.normalized())
        vertices.extend(struct.pack("<hhhbbbBBB", *q, *normal, tone, bones.index(bone), 0))
    for f in bm.faces:
        indices.extend(base+v.index for v in f.verts)
    bm.free()

def pose(p, x=0, y=0, z=0):
    return Matrix.Translation(Vector(p)) @ Euler((x,y,z)).to_matrix().to_4x4()

def pad(t, bone, c, p, size, r=2, seg=2, angle=0):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=Vector(size), verts=list(bm.verts))
    if r:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=min(r,min(size)*.49), segments=seg, affect="EDGES", profile=.55)
    export(bm,bone,c,t @ pose(p,z=angle))

def snap(t,bone,c,p,r):
    bm=bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=12, radius1=r, radius2=r*.79, depth=2.6)
    export(bm,bone,c,t @ pose(p))

def pocket(t,bone,w,h,d):
    pad(t,bone,1,(0,0,0),(w,h,d),19,4)
    pad(t,bone,2,(0,h*.24,d*.47),(w+1,h*.46,14),6)
    pad(t,bone,0,(0,h*.24,d*.47+2),(w-7,h*.46-5,12),5)
    pad(t,bone,3,(0,2,d*.53),(w*.19,h*.77,6),2)
    pad(t,bone,2,(0,-h*.07,d*.53+4),(w*.27,22,8),3)
    pad(t,bone,4,(0,-h*.07,d*.53+7),(w*.15,13,4),2)
    snap(t,bone,4,(0,h*.21,d*.53+4),3.7)
    for sign in [-1,1]:
        pad(t,bone,3,(sign*w*.274,h*.079,d*.47+8),(w*.296,1.9,1.9),.9,1)
        pad(t,bone,0,(sign*w*.263,-h*.326,d*.487),(w*.27,6,4),1,1,.19*sign)
        pad(t,bone,0,(sign*w*.299,-h*.264,d*.481),(w*.218,4,3),1,1,-.17*sign)
    for sign in [-1,1]:
        pad(t,bone,3,(sign*(w/2-5),-h*.13,d*.45),(3,h*.51,5),1,1)

# A rounded evacuation pack, cross-webbing, buckles and a two-tone field patch.
t=pose((0,1336,-193),y=math.pi)
pad(t,"Spine2",1,(0,0,0),(251,269,88),34,5)
pad(t,"Spine2",0,(0,0,18),(238,259,69),26,4)
pad(t,"Spine2",3,(0,134,-8),(87,22,24),7)
for j in range(4):
    pad(t,"Spine2",3,(0,-94+j*39,53),(205,20,6),2)
    for s in [-1,1]:
        pad(t,"Spine2",1,(s*46,-94+j*39,57),(4,20,3),1,1)
for s in [-1,1]:
    pad(t,"Spine2",2,(s*80,0,56),(26,233,10),4)
    pad(t,"Spine2",3,(s*80,0,59),(19,229,8),2)
    pad(t,"Spine2",2,(s*80,-60,63),(34,38,13),3)
    pad(t,"Spine2",4,(s*80,-57,68),(22,19,6),2)
    pad(t,"Spine2",3,(s*80,-57,72),(13,7,3),1)
pad(t,"Spine2",2,(0,75,52),(120,60,11),4)
pad(t,"Spine2",0,(0,75,56),(113,54,8),3)
for i in [-1,0,1]:
    pad(t,"Spine2",5,(i*19,75,61),(11,34,3),1,1,-.47)
# Chest and shoulder webbing on the actual suit surface.
for s in [-1,1]:
    t=pose((s*103,1434,144),x=-.32,y=s*.16,z=-s*.08)
    pad(t,"Spine2",2,(0,0,0),(42,180,20),8)
    pad(t,"Spine2",3,(0,0,8),(31,176,12),4)
    pad(t,"Spine2",4,(0,-22,14),(41,33,11),4)
    pad(t,"Spine2",2,(0,-22,18),(29,19,8),2)
    pad(t,"Spine2",3,(0,-22,23),(20,11,3),1)
    for y in [18,43,68]:
        pad(t,"Spine2",1,(0,y,15),(38,12,6),2)
    t=pose((s*69,1242,211),x=.015,y=s*.17,z=-s*.02)
    pocket(t,"Spine1",109,137,53)
# Small topstitched name band and field markings.
t=pose((0,1395,172),x=-.21)
pad(t,"Spine2",2,(0,0,0),(135,44,13),4)
pad(t,"Spine2",0,(0,0,6),(126,35,6),2)
for i in [-1,0,1]:
    pad(t,"Spine2",5,(i*16,0,10),(9,24,3),1,1,-.47)
# Outer thigh and sleeve patches use the proximal limb joints.
for s,b in [(-1,"Right"),(1,"Left")]:
    t=pose((s*248,767,-4),y=s*1.52,z=s*.12)
    pocket(t,b+"UpLeg",114,139,52)
    t=pose((s*309,1380,-32),y=s*1.56,z=s*.589)
    pad(t,b+"Arm",2,(0,0,0),(84,93,23),9)
    pad(t,b+"Arm",0,(0,0,11),(77,85,10),4)
    for i in [-1,0,1]:
        pad(t,b+"Arm",5,(i*14,14,17),(8,33,3),1,1,-.47)
    pad(t,b+"Arm",3,(0,-22,16),(49,9,3),1)

assert len(vertices)//12 < 65536
data = dict(bones=bones,parts=parts,vertices=base64.b64encode(vertices).decode(),indices=base64.b64encode(struct.pack("<%dH"%len(indices),*indices)).decode())
path = Path(__file__).parent / "src" / "costume.js"
trailer = path.read_text(encoding="utf-8-sig").split("// RUNTIME")[-1]
path.write_text("// Generated by costume-build.py using Blender "+bpy.app.version_string+"\nconst suitParts="+json.dumps(data,separators=(',',':'))+"\n// RUNTIME"+trailer,encoding="utf-8")
print(parts,"pieces",len(vertices)//12,"vertices",len(indices)//3,"triangles")
