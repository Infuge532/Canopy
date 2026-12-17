"""Civilian art with CC0 MakeHuman profiles for Canopy. Run with the bpy 5.2 Python module.
Z up, facing -Y in Blender. Legacy handcrafted accessories use a horizontal UV code.
"""
import bpy,bmesh,math,random
from mathutils import Vector,Quaternion
from math import sin,cos,pi,sqrt,tau
from pathlib import Path
random.seed(92)
out=Path(__file__).parent/'assets'
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.fps=60
arm=bpy.data.armatures.new('Canopy | market walk')
rig=bpy.data.objects.new('VillageRig',arm);scene.collection.objects.link(rig)
bpy.context.view_layer.objects.active=rig;rig.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
def bone(n,start,end,parent=None):
 b=arm.edit_bones.new(n);b.head=start;b.tail=end
 if parent:b.parent=arm.edit_bones[parent]
bone('Pelvis',(0,0,.905),(0,0,1.055))
bone('Chest',(0,0,1.055),(0,0,1.451),'Pelvis')
bone('Neck',(0,0,1.451),(0,0,1.526),'Chest')
bone('Head',(0,0,1.526),(0,0,1.726),'Neck')
for side,s in [('L',-1),('R',1)]:
 bone('Arm'+side,(s*.19,0,1.386),(s*.245,0,1.093),'Chest')
 bone('Elbow'+side,(s*.245,0,1.093),(s*.257,-.057,.846),'Arm'+side)
 bone('Hand'+side,(s*.257,-.057,.846),(s*.259,-.084,.709),'Elbow'+side)
 bone('Thigh'+side,(s*.095,0,.903),(s*.108,-.023,.481),'Pelvis')
 bone('Shin'+side,(s*.108,-.023,.481),(s*.108,0,.103),'Thigh'+side)
 bone('Foot'+side,(s*.108,0,.103),(s*.108,-.152,.044),'Shin'+side)
bpy.ops.object.mode_set(mode='OBJECT')
palette=['a9704a','7d4836','bd8053','3b241c','171211','f0ddba','8c5244','356d71','284d54','d8c297','544f44','383a36','634836','312e2a','cc9145','a06132','9f3a2d','83904c','d4bf90','dec792','284644','352f28','cc8462']
def rgb(s):
 return tuple((int(s[i:i+2],16)/255)**2.2 for i in (0,2,4))+(1,)
def empty():
 global verts,faces,zones,weights
 verts=[];faces=[];zones=[];weights=[]
empty()
def add(v,zone,bone):
 verts.append(v);zones.append(zone);weights.append(bone)
simplify=False
def loft(rows,c,b,n=20,fold=0):
 if simplify:n=max(4,round(n*.45))
 start=len(verts)
 for j,(x,y,z,rx,ry,*extra) in enumerate(rows):
  for i in range(n):
   a=tau*i/n
   k=1+fold*(.56*cos(6*a+2*z)+.27*cos(10*a+21*z)+.22*sin(19*a-z))
   add((x+rx*sin(a)*k,y-ry*cos(a)*k,z+fold*.115*sin(a*3+z*26)),c,extra[0] if extra else b)
  if j:
   q=start+n*(j-1)
   for i in range(n):
    u=(i+1)%n;faces.append((q+i,q+u,q+n+u,q+n+i))
 faces.append(tuple(range(start,start+n))[::-1]);faces.append(tuple(range(len(verts)-n,len(verts))))
def oval(x,y,z,w,d,h,c,b,n=10,steps=7):
 if simplify:steps=max(3,steps//2)
 loft([(x,y,z-h*cos(pi*i/steps),w*sin(pi*i/steps),d*sin(pi*i/steps)) for i in [.075,*range(1,steps),steps-.075]],c,b,n)
def tube(a,b,r,c,j,n=7,r2=None):
 if simplify:n=4
 start=len(verts);a=Vector(a);b=Vector(b)
 axis=(b-a).normalized()
 u=axis.cross(Vector((0,0,1) if abs(axis.z)<.9 else (1,0,0))).normalized()
 v=axis.cross(u)
 for p,R in [(a,r),(b,r if r2 is None else r2)]:
  for i in range(n):
   add(tuple(p+(u*cos(i*tau/n)+v*sin(i*tau/n))*R),c,j)
 for i in range(n):
  q=start+i;k=start+(i+1)%n;faces.append((q,k,k+n,q+n))
 faces.append(tuple(range(start,start+n))[::-1]);faces.append(tuple(range(start+n,start+2*n)))
def line(points,r,c,b):
 for a,z in zip(points,points[1:]):tube(a,z,r,c,b)
def ribbon(ctrl,w,c,b):
 # A single rounded strip with continuous normals follows the shoulder.
 q=[Vector(co) for co in ctrl]
 pts=[]
 for i in range(len(q)-1):
  a,r,t,d=q[max(i-1,0)],q[i],q[i+1],q[min(i+2,len(q)-1)]
  for j in range(5):
   f=j/5
   pts.append(.5*(2*r+(t-a)*f+(2*a-5*r+4*t-d)*f*f+(-a+3*r-3*t+d)*f*f*f))
 pts.append(q[-1]);start=len(verts);u=Vector((1,0,0))
 for j,p in enumerate(pts):
  tang=(pts[min(j+1,len(pts)-1)]-pts[max(0,j-1)]).normalized()
  n=tang.cross(u).normalized();u=n.cross(tang).normalized()
  for k in range(12):
   angle=k*tau/12
   add(tuple(p+(cos(angle)*w)*u+(.004*sin(angle))*n),c,b)
  if j:
   i=start+12*(j-1)
   for k in range(12):
    nxt=(k+1)%12;faces.append((i+k,i+nxt,i+nxt+12,i+k+12))
def save(name):
 m=bpy.data.meshes.new(name);m.from_pydata(verts,[],faces);m.update()
 o=bpy.data.objects.new(name,m);scene.collection.objects.link(o);o.parent=rig
 u=m.uv_layers.new(name='Material code')
 col=m.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='POINT')
 groups={b.name:o.vertex_groups.new(name=b.name) for b in arm.bones}
 for i,(zone,weight) in enumerate(zip(zones,weights)):
  col.data[i].color=rgb(palette[zone])
  if type(weight) is str:groups[weight].add([i],1,'REPLACE')
  else:
   a,b,t=weight;groups[a].add([i],1-t,'REPLACE');groups[b].add([i],t,'REPLACE')
 for p in m.polygons:p.use_smooth=True
 for li,loop in enumerate(m.loops):
  idx=loop.vertex_index;u.data[li].uv=((zones[idx]+.5)/32,verts[idx][2]*.5)
 mod=o.modifiers.new('Deform','ARMATURE');mod.object=rig
 mat=bpy.data.materials.new('Cloth | '+name);mat.use_nodes=True
 bs=mat.node_tree.nodes.get('Principled BSDF');bs.inputs['Roughness'].default_value=.81
 node=mat.node_tree.nodes.new('ShaderNodeVertexColor');node.layer_name='Color'
 mat.node_tree.links.new(node.outputs[0],bs.inputs[0]);m.materials.append(mat)
 print(name,len(verts),len(faces))
 empty()
# Fitted anatomical surfaces, garment folds, skin atlas and shape keys.
import runpy
H='Head';C='Chest';P='Pelvis'
runpy.run_path(str(out.parent/'resident-portrait.py'),init_globals={'rig':rig,'out':out,'scene':scene})
runpy.run_path(str(out.parent/'resident-expression.py'),init_globals={'rig':rig,'out':out,'scene':scene})
runpy.run_path(str(out.parent/'resident-detail.py'),init_globals={'rig':rig,'out':out,'scene':scene})
# Fine wire frames, hinge studs and hooked temples.
for s in [-1,1]:
 def rim(a):
  return (s*(.036+.027*cos(a)),-.108+.004*cos(a),1.61+.019*sin(a))
 for j in range(24):tube(rim(tau*j/24),rim(tau*(j+1)/24),.002,21,H,5)
 line([(s*.062,-.104,1.615),(s*.079,-.094,1.618),(s*.094,-.019,1.617),(s*.094,.012,1.606)],.0026,21,H)
 oval(s*.074,-.098,1.617,.0035,.0025,.0035,14,H,8,4)
line([(-.011,-.111,1.614),(0,-.113,1.618),(.011,-.111,1.614)],.002,21,H)
save('Spectacles')

# Interchangeable accessories bound to the same rig.
loft([(0,.012,z,r,r*1.05) for z,r in [(1.658,.191),(1.665,.19),(1.68,.13),(1.684,.11),(1.693,.106),(1.759,.099),(1.779,.08),(1.785,.001)]],18,H,32,.009)
loft([(0,.012,1.686,.111,.116),(0,.012,1.707,.108,.114)],12,H,32)
# Interlocking brim rows and raised band stitching.
for radius,z in [( .188,1.665),(.181,1.668),(.105,1.715),(.103,1.736),(.096,1.756)]:
 loft([(0,.012,z-.001,radius,radius*1.05),(0,.012,z,radius+.001,(radius+.001)*1.05),(0,.012,z+.001,radius,radius*1.05)],19,H,36,.008)
save('GardenHat')
# Cloth bag with a leather shoulder strap and button.
# Bias the strap over the seam and bridge the collar instead of burying it.
ribbon([(-.14,.021,1.457),(-.14,-.036,1.459),(-.138,-.085,1.451),(-.128,-.12,1.42),(-.113,-.147,1.378),(-.051,-.169,1.28),(.066,-.157,1.164),(.157,-.141,1.08),(.192,-.092,.978)],.015,12,C)
ribbon([(-.14,.021,1.457),(-.122,.119,1.371),(.051,.145,1.167),(.192,.079,.984)],.012,12,C)
loft([(.189,0,z,w,d) for z,w,d in [(.761,.032,.104),(.791,.054,.13),(.967,.054,.123),(.99,.04,.119)]],15,P,18)
oval(.233,0,.928,.017,.118,.065,12,P,16)
oval(.25,0,.896,.005,.014,.013,14,P)
save('MarketBag')
# A split hem follows the leading leg instead of clipping through it.
for side,s in [('L',-1),('R',1)]:
 thigh='Thigh'+side
 loft([(s*.089,-.161,z,w,d,b) for z,w,d,b in [(.629,.091,.039,thigh),(.716,.093,.037,(thigh,P,.12)),(.801,.094,.036,(thigh,P,.32)),(.907,.094,.037,P)]],18,P,16,.016)
loft([(0,-.156,z,w,d,b) for z,w,d,b in [(.881,.186,.041,P),(.929,.176,.038,P),(1.013,.162,.031,(P,C,.45)),(1.21,.136,.023,C),(1.327,.104,.023,C)]],18,C,20,.019)
for s in [-1,1]:ribbon([(.092*s,-.157,1.31),(.128*s,-.116,1.423),(.128*s,-.074,1.453),(.126*s,0,1.455),(.139*s,.079,1.405)],.012,18,C)
loft([(0,0,.963,.192,.138),(0,0,.994,.191,.139)],15,P,28)
# Folded top seam, reinforced angled pocket, brass apron rings.
line([(-.095,-.189,1.313),(0,-.19,1.313),(.095,-.189,1.313)],.0032,19,C)
line([(-.078,-.194,1.103),(-.078,-.199,.989),(0,-.204,.972),(.078,-.199,.989),(.078,-.194,1.103)],.0028,19,P)
tube((-.082,-.195,1.103),(.082,-.195,1.103),.005,19,P)
for x in [-.089,.089]:
 oval(x,-.185,1.31,.006,.003,.006,14,C)
save('Apron')
# The same Actions are editable in Blender and embedded into the shipping GLB.
for label in ('GardenHat','Apron','MarketBag'):
 bpy.data.objects[label].hide_set(True)
runpy.run_path(str(out.parent/'resident-actions.py'), init_globals={'rig':rig,'out':out,'scene':scene})
