"""Blender 5.2.6. CANOPY original, solid display props.
The profiles are stylized game art in arbitrary canvas coordinates.
No mechanisms, functional internal geometry or manufacturing dimensions.
"""
import bpy,bmesh,math,random
from mathutils import Vector
from pathlib import Path
from math import sin,cos,pi
from collections import defaultdict
random.seed(31)
bpy.ops.wm.read_factory_settings(use_empty=True)
out=Path('assets').resolve()
colors={'Slate':(0x343b3d,.44,.45),'Ebony':(0x202525,.64,.08),'Edge':(0x686e6d,.32,.65),
'Graphite':(0x272b2c,.37,.56),'Ash':(0x414645,.47,.3),'Cord':(0x656044,.79,.02),
'Olive':(0x575742,.66,.12),'Glass':(0x193a38,.15,.65),'Gold':(0xb39257,.43,.5),
'White':(0xb8b49e,.59,.23),'Shade':(0x121515,.7,.05)}
mats={}
for name,(rgb,r,m) in colors.items():
 mat=bpy.data.materials.new(name)
 mat.use_nodes=True
 col=tuple(((rgb>>i&255)/255)**2.2 for i in [16,8,0])+(1.,)
 mat.diffuse_color=col
 s=mat.node_tree.nodes.get('Principled BSDF')
 s.inputs['Base Color'].default_value=col;s.inputs['Metallic'].default_value=m;s.inputs['Roughness'].default_value=r
 mats[name]=mat
def piece(verts,faces,color,b):
 obj=bpy.data.meshes.new(color)
 obj.from_pydata(verts,[],faces)
 bm=bmesh.new();bm.from_mesh(obj)
 bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:])
 if b:
  bmesh.ops.bevel(bm,geom=[e for e in bm.edges if e.calc_face_angle(0)>.38],offset=b,segments=3,affect='EDGES',profile=.5,clamp_overlap=True)
 bm.normal_update()
 base=len(points[color]);points[color].extend(tuple(v.co) for v in bm.verts)
 bm.verts.index_update()
 polys[color].extend([base+v.index for v in f.verts] for f in bm.faces)
 bm.free();bpy.data.meshes.remove(obj)
def cut(c,xy,w,b=.65,y=0):
 n=len(xy)
 v=[(x,r+y,z) for r in [-w/2,w/2] for x,z in xy]
 piece(v,[list(range(n)),list(range(n,2*n))]+[[i,(i+1)%n,(i+1)%n+n,i+n] for i in range(n)],c,b)
def tile(c,x,z,l,h,w,b=.5,y=0,s=0):
 cut(c,[(x-l/2-s,z-h/2),(x+l/2-s,z-h/2),(x+l/2+s,z+h/2),(x-l/2+s,z+h/2)],w,b,y)
def bead(c,x,z,l,r,b=.22,y=0,spin=0,n=28):
 v=[]
 for i in [-1,1]:
  for j in range(n):
   a=2*pi*j/n
   v.append((x+i*l/2*cos(spin)-sin(spin)*sin(a)*r,y+i*l/2*sin(spin)+cos(spin)*sin(a)*r,z+r*cos(a)))
 piece(v,[list(range(n)),list(range(n,n*2))]+[[j,(j+1)%n,(j+1)%n+n,j+n] for j in range(n)],c,b)
def studs(xs,z,y,r=.65):
 for side in [-1,1]:
  for x in xs:
   bead('Shade',x,z,.33,r+.15,.06,y*side,pi/2,16)
   bead('Edge',x,z,.4,r,.046,(y+.12)*side,pi/2,12)
   bead('Graphite',x,z,.44,r*.48,0,(y+.16)*side,pi/2,6)
def stripes(c,x,z,count,pace,h,d,slope=.15):
 for side in [-1,1]:
  for j in range(count):tile(c,x+j*pace,z,pace*.47,h,.31,.115,side*d,slope)
def logo(x,z,y):
 for s in [-1,1]:
  tile('Shade',x,z,7.3,2.77,.33,.14,y*s)
  for k in range(3):tile('Gold' if k==2 else 'White',x-2+k*1.46,z,.66,1.63,.18,.036,(y+.19)*s,.38)
  for i in range(4):tile('White',x+1.49+i*.42,z,.13,.78,.08,.013,(y+.19)*s)
def finish(label,offset):
 models=[]
 for color,coords in points.items():
  data=bpy.data.meshes.new(label+' / '+color);data.from_pydata(coords,[],polys[color]);data.materials.append(mats[color])
  ob=bpy.data.objects.new(data.name,data);bpy.context.collection.objects.link(ob)
  ob.scale=(.01,.01,.01)
  models.append(ob)
  data.update();uv=data.uv_layers.new(name='Canvas')
  for f in data.polygons:
   k=max(range(3),key=lambda i:abs(f.normal[i]))
   f.use_smooth=True
   for j in f.loop_indices:
    v=data.vertices[data.loops[j].vertex_index].co
    uv.data[j].uv=(v[(k+1)%3]*.035,v[(k+2)%3]*.035)
  mod=ob.modifiers.new('Soft lacquer','WEIGHTED_NORMAL');mod.keep_sharp=True
  bpy.context.view_layer.objects.active=ob
  bpy.ops.object.modifier_apply(modifier=mod.name)
 bpy.ops.object.select_all(action='DESELECT')
 for o in models:o.select_set(True)
 bpy.ops.export_scene.gltf(filepath=str(out/(label+'.glb')),export_format='GLB',use_selection=True,export_animations=False,export_cameras=False,export_lights=False)
 for o in models:o.location.z=offset
 print('STUDIO',label,len(models),sum(len(o.data.polygons) for o in models))
points,polys=defaultdict(list),defaultdict(list)
cut('Ebony',[(-46,6),(-42,-2),(-49,-19),(-47,-23),(-31,-23),(-21,-3),(-16,-1),(21,0),(30,5),(29,10),(-45,11)],12.8,1.4)
cut('Graphite',[(-50,7),(-49,14),(-45,18),(39,18),(46,14),(46,6),(24,3),(-32,4)],14.5,1.56)
cut('Slate',[(-48,13),(-45,19),(38,19),(43,15),(44,12),(-45,11)],12,.86)
tile('Ebony',-39,-10,15,21,14,1.21,0,3)
tile('Graphite',-41,-22,20,3.5,15,.83)
tile('Slate',-25,20,11,2,10,.58)
for s in [-1,1]:
 tile('Ebony',-33,21,5,4,3,.54,4*s)
 tile('White',-35.48,21,.24,1.48,1.46,.09,4*s)
 tile('Ash',-2,10,27,3,.64,.25,7*s)
 tile('Slate',-39,-10,13,17,.64,.41,7*s,2.75)
 tile('Graphite',-25,3.49,12,2.5,1.11,.4,6.79*s)
 tile('Ebony',-47,10.22,2.17,8,8,.67)
tile('Graphite',38,20.4,4,3,2,.47)
stripes('Shade',-43,11,11,1.68,9,7.28,1.3)
stripes('Ebony',23,11,6,2.12,6.5,7.28,.79)
for j in range(9):stripes('Graphite',-47+j*.56,-17+j*1.68,8,1.4,1,7.41,.23)
studs([-24,8,27],4.65,6.7,1.12);logo(-1,10,7.51)
tile('Ebony',-8,-5,21,2,6,.56);tile('Ebony',1,-2,2,7,6,.62,0,1)
finish('pistol',0)
for label in ['smg','sniper','patrol']:
 points,polys=defaultdict(list),defaultdict(list)
 long=label=='sniper';patrol=label=='patrol'
 H=.68 if long else .88 if patrol else 1
 def slab(c,x,z,l,h,w,b=.34,y=0,s=0):tile(c,x,z*H,l,h*H,w*H,b,y*H,s)
 paint='Olive' if long else 'Ash' if patrol else 'Slate'
 cut('Ebony',[(-49,-7*H),(-48,6*H),(-34,7*H),(-17,4*H),(-10,0),(-13,-3*H),(-33,-2*H),(-46,-8*H)],5*H,.69)
 slab('Graphite',-48,-1,3,15,6,.66)
 slab(paint,-34,5.1,20,4.5,5.95,.71)
 cut('Graphite',[(-22,5*H),(-20,9*H),(12,8*H),(16,3*H),(13,-3*H),(-15,-3*H),(-22,0)],7*H,.63)
 slab(paint,-3,4,37,6.8,7.35,.62)
 slab('Ebony',-12,-6,6,13,4.7,.72,0,1.45)
 slab('Graphite',0,-5.9,7.7,12,4.7,.65,0,-.59)
 slab('Slate',0,-10.66,8.08,1.6,4.9,.41)
 slab('Ebony',-6,-3.25,9,1.5,3.85,.31)
 bead('Graphite',29,3*H,41,1.58*H,.31)
 bead('Ebony',46.6,3*H,7,2.34*H,.32)
 slab('Slate',22.4,3,24,7.15,6.85,.62)
 slab('Ebony',24,.12,22.8,2.8,7.06,.53)
 slab('Graphite',6,7.47,58,1,4.85,.16)
 for j in range(42):
  slab('Graphite',-21+j*1.32,8.32,.931,1.13,4.81,.109)
 for s in [-1,1]:
  slab('Graphite',-12,3.8,10,3.2,.66,.31,3.66*s)
  slab('Shade',1,4.3,9.26,1.77,.39,.17,3.6*s)
  slab('Graphite',22,3.3,21.5,3.96,.54,.24,3.53*s)
  for j in range(9):slab('Shade',13.5+j*2.1,3.32,1.37,2.25,.25,.11,3.76*s,.31)
  for j in range(3):slab('Shade',-2.6+j*1.95,-6.6,.72,5.2,.31,.12,2.32*s,-.23)
  slab('Ebony',-21.5,5,1,3.25,1.21,.22,3.34*s)
  slab('Gold',-20,5,1.9,.56,.49,.12,3.65*s)
 studs([-18.2,-5.3,7.5,10,34],1.8*H,3.63*H,.53*H)
 logo(-12,3.84*H,4.05*H)
 if long or patrol:
  for i in range(8):
   slab('Cord',17+1.14*i,3,.97,7.8,7.94,.32,0,random.uniform(.19,.68))
 if long:
  for x in [-10,1]:
   slab('Ebony',x,10.4,3,5.2,4.2,.42)
  for x,l,r,c in [(-4.5,27,2.36,'Graphite'),(-15.8,6,3.37,'Ebony'),(-17.6,1.51,3.49,'Slate'),(8.2,6,3.4,'Graphite'),(-9.7,2,3.02,'Slate'),(.6,2,3.01,'Slate')]:
   bead(c,x,8.26,l,r,.21)
  for j in range(9):bead('Ash',-16+j*.4,8.26,.21,3.41,.045)
  bead('Glass',-18.82,8.26,.12,2.82,.031)
  bead('Graphite',-4.2,8.26,7.65,1.64,.29,0,pi/2)
  for j in range(4):bead('Slate',-4.2,8.26,.19,1.66,.036,3.61-j*.31,pi/2)
 else:
  slab('Ebony',-13,9.56,8,2.4,5.94,.26)
  for side in [-1,1]:slab('Graphite',-13,11.79,4.3,4.86,1.01,.28,side*2.33)
  if patrol:slab('Ash',-13,14.13,4.28,1.04,5.72,.31)
  slab('Graphite',32,10,2.97,4,1.15,.21)
 finish(label,{'smg':.48,'sniper':.88,'patrol':1.25}[label])
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Canopy-Props.blend'),compress=True)
