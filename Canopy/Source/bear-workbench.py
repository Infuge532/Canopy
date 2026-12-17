"""Canopy brown bear. Original lofted anatomy, sculpt, directional fur, armature and actions.
Run cache/blender/python.exe bear-workbench.py to rebuild both files. Use
--export to bake the edited assets/bear.blend without regenerating the sculpt.
Coordinates in the source are right, forward, height, metres. Blender maps the
second component to -Y. The exported rig faces game +Z with Y up.
"""
from pathlib import Path
import bpy,bmesh,numpy as np,sys,os,json,math,random
from math import sin,cos,sqrt,atan2,acos,pi,tau,exp
from mathutils import Vector,Quaternion,Matrix
out=Path(__file__).resolve().parent/'assets'
cache=out.parent/'cache'
clips={'Idle':240,'Walk':72,'Charge':36,'Pounce':66,'Maul':84,'FlinchL':33,'FlinchR':33,'Fall':96}
R=random.Random(7205)
V=Vector
def v(x=0,y=0,z=0):return V((x,-y,z))
X,Y,Z=v(1),v(0,1),v(0,0,1)
def clamp(t,a=0,b=1):return min(b,max(a,t))
def smooth(t):
 t=clamp(t);return t*t*(3-2*t)
def mix(a,b,t):return a+(b-a)*t
def beat(t,a,b,c,d):return smooth((t-a)/(b-a))*(1-smooth((t-c)/(d-c)))
def bell(t):return exp(-t*t)
def Q(pitch=0,roll=0,yaw=0):return Quaternion(Z,yaw)@Quaternion(Y,roll)@Quaternion(X,-pitch)
def interp(keys,t):
 for a,b in zip(keys,keys[1:]):
  if t<=b[0]:return mix(a[1],b[1],smooth((t-a[0])/(b[0]-a[0])))
 return keys[-1][1]
def mesh(name,pts,faces):
 m=bpy.data.meshes.new(name)
 m.from_pydata(pts,[],faces);m.update()
 bm=bmesh.new();bm.from_mesh(m);bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]);bm.to_mesh(m);bm.free()
 obj=bpy.data.objects.new(name,m);bpy.context.scene.collection.objects.link(obj)
 return obj
def circle_mesh(pts,faces,ring,n=22):
 start=len(pts)
 for j,center in enumerate(ring):
  for i in range(n):
   pts.append(center(i*tau/n))
   if j:
    k=start+j*n+i;l=start+j*n+(i+1)%n
    faces.append((k-n,l-n,l,k))
 faces.append(tuple(start+i for i in reversed(range(n))))
 faces.append(tuple(len(pts)-n+i for i in range(n)))
def irregular(n,a):return 1+.007*sin(a*5+n)+.008*cos(a*7-.9*n)
def loft(pts,faces,rows,n=28):
 circle_mesh(pts,faces,[lambda a,f=f,b=b,t=t,w=w:v(w*sin(a)*irregular(f,a),f,(b+t)*.5+(t-b)*.5*cos(a)) for f,b,t,w in rows],n)
def limb(pts,faces,s,rows):
 circle_mesh(pts,faces,[lambda a,z=z,x=x,f=f,r=r,d=d:v(s*(x+r*sin(a)),f+d*cos(a),z) for z,x,f,r,d in rows],22)
def ellipsoid(pts,faces,c,size,q=Q(),n=15,m=10):
 rx,ry,rz=size
 rings=[]
 for i in range(m+1):
  t=mix(-pi*.495,pi*.495,i/m)
  rings.append(lambda a,t=t:c+q@v(rx*cos(a)*cos(t),ry*sin(a)*cos(t),rz*sin(t)))
 circle_mesh(pts,faces,rings,n)
def sculpt():
 p=[];f=[]
 loft(p,f,[(-.977,.82,.94,.067),(-.93,.658,1.094,.223),(-.83,.54,1.168,.318),(-.68,.465,1.218,.372),(-.48,.451,1.234,.383),(-.28,.408,1.219,.391),(-.07,.425,1.218,.406),(.136,.445,1.255,.425),(.308,.434,1.333,.425),(.438,.441,1.367,.414),(.534,.47,1.364,.388),(.629,.532,1.316,.34),(.726,.611,1.273,.323),(.83,.692,1.262,.298),(.95,.777,1.229,.21),(1.056,.869,1.18,.099)])
 # Chin detached for independent jaw travel. The low forehead and saddle
 # leave room for a rounded bridge and the broad nasal pad.
 loft(p,f,[(.78,.77,1.224,.16),(.873,.724,1.276,.259),(.979,.747,1.293,.285),(1.069,.771,1.284,.271),(1.139,.813,1.248,.225),(1.191,.823,1.193,.178),(1.241,.834,1.114,.148),(1.291,.842,1.073,.147),(1.383,.837,1.026,.139),(1.447,.842,1.006,.117),(1.493,.883,.986,.071)])
 for s in [-1,1]:
  # Large triceps, broad inner elbow, narrow carpus and spreading paw.
  limb(p,f,s,[(1.22,.212,.406,.065,.11),(1.1,.253,.441,.157,.235),(.929,.266,.463,.178,.224),(.793,.273,.408,.174,.208),(.646,.272,.337,.164,.182),(.535,.263,.307,.145,.158),(.395,.261,.369,.134,.168),(.258,.248,.448,.115,.134),(.16,.241,.492,.108,.122),(.087,.24,.535,.108,.13)])
  limb(p,f,s,[(1.142,.185,-.586,.1,.13),(1.026,.221,-.585,.181,.268),(.861,.241,-.573,.206,.298),(.681,.26,-.504,.188,.266),(.532,.251,-.475,.163,.196),(.398,.238,-.564,.124,.179),(.272,.235,-.642,.095,.119),(.197,.239,-.673,.087,.111),(.09,.239,-.619,.089,.145)])
  for front in [True,False]:
   y=.544 if front else -.57
   ellipsoid(p,f,v(s*.24,y,.095),(.117,.172,.089),n=24)
   for i in range(-2,3):
    ellipsoid(p,f,v(s*(.24+i*.043),y+.119-.014*i*i,.074),(.039,.081,.067),n=13)
  ellipsoid(p,f,v(s*.127,1.119,1.121),(.079,.039,.034),Q(.1,s*.21),n=16)
  ellipsoid(p,f,v(s*.089,1.376,.91),(.067,.092,.077),n=16)
 ellipsoid(p,f,v(0,-.958,.861),(.089,.102,.114))
 ob=mesh('BearHide',p,f)
 bpy.context.view_layer.objects.active=ob;ob.select_set(True)
 ob.data.remesh_voxel_size=.016
 bpy.ops.object.voxel_remesh()
 mod=ob.modifiers.new('Soften planes','SMOOTH');mod.factor=.547;mod.iterations=4
 bpy.ops.object.modifier_apply(modifier=mod.name)
 mod=ob.modifiers.new('Preserve the silhouette','DECIMATE')
 mod.ratio=min(1,18100/(2*len(ob.data.polygons)))
 bpy.ops.object.modifier_apply(modifier=mod.name)
 for pt in ob.data.vertices:
  x,ny,z=pt.co;y=-ny
  # Eye sockets recessed behind the eyebrows. Break the perfectly flat feet.
  pt.co.y+=.026*bell((abs(x)-.134)/.056)*bell((y-1.2)/.072)*bell((z-1.077)/.049)
  if z<.049:pt.co.z=max(.003,z-.011)
  if y>1.07 and z>1.018:pt.co.y+=.008*bell((abs(x)-.133)/.08)*bell((z-1.098)/.068)
 ob.data.update()
 return ob

guide={}
def node(name,a,b,parent):
 guide[name]=(a,b,parent)
node('Root',v(),v(0,0,.29),None)
node('Pelvis',v(0,-.564,.862),v(0,-.11,.915),'Root')
node('Spine',v(0,-.11,.915),v(0,.363,.982),'Pelvis')
node('Chest',v(0,.363,.982),v(0,.656,1.016),'Spine')
node('Neck',v(0,.656,1.016),v(0,.915,1.038),'Chest')
node('Head',v(0,.915,1.038),v(0,1.48,.954),'Neck')
node('Jaw',v(0,1.05,.863),v(0,1.412,.805),'Head')
sides=[(1,'.L'),(-1,'.R')]
for s,d in sides:
 a=v(s*.261,.472,.982);b=v(s*.263,.281,.554);c=v(s*.24,.487,.135)
 node('Shoulder'+d,a,b,'Chest');node('Forearm'+d,b,c,'Shoulder'+d)
 node('FrontPaw'+d,c,v(s*.24,.747,.093),'Forearm'+d)
 a=v(s*.237,-.59,.891);b=v(s*.255,-.376,.567);c=v(s*.24,-.657,.134)
 node('Thigh'+d,a,b,'Pelvis');node('Shin'+d,b,c,'Thigh'+d)
 node('HindPaw'+d,c,v(s*.24,-.383,.068),'Shin'+d)
 node('Ear'+d,v(s*.206,.918,1.198),v(s*.257,.91,1.365),'Head')
 node('Lid'+d,v(s*.137,1.153,1.077),v(s*.137,1.156,1.117),'Head')
def armature():
 data=bpy.data.armatures.new('Ursus | armature')
 ob=bpy.data.objects.new('BearRig',data)
 bpy.context.scene.collection.objects.link(ob)
 bpy.context.view_layer.objects.active=ob
 bpy.ops.object.mode_set(mode='EDIT')
 for name,(a,b,parent) in guide.items():
  bone=data.edit_bones.new(name);bone.head=a;bone.tail=b
  if parent:bone.parent=data.edit_bones[parent]
 bpy.ops.object.mode_set(mode='OBJECT')
 ob.show_in_front=True;data.display_type='STICK'
 return ob
def skin(p):
 x,ny,z=p;y=-ny
 d='.L' if x>0 else '.R'
 limb=1-smooth((z-.448)/.58)
 limb=max(limb,smooth((abs(x)-.166)/.20)*(1-smooth((z-.705)/.455)))
 limb*=smooth((abs(y)-.035)/.224)*(1-smooth((y-.643)/.144))
 if z<.33:limb=1
 if z>.66 and y>.74:limb=0
 weights={}
 if limb>.001:
  front=y>=0
  foot=1-smooth((z-.126)/.103)
  upper=smooth((z-.411)/.27)
  weights[('FrontPaw' if front else 'HindPaw')+d]=limb*foot
  weights[('Forearm' if front else 'Shin')+d]=limb*(1-foot)*(1-upper)
  weights[('Shoulder' if front else 'Thigh')+d]=limb*(1-foot)*upper
 if limb<.999:
  nexts=[('Pelvis',-.513,-.015),('Spine',.061,.52),('Chest',.475,.793),('Neck',.737,1.012)]
  prev=1-limb
  for name,lo,hi in nexts:
   rem=prev*smooth((y-lo)/(hi-lo))
   if prev-rem>.001:weights[name]=prev-rem
   prev=rem
  weights['Head']=prev
 top=sorted(weights.items(),key=lambda pair:-pair[1])[:4]
 total=sum(w for k,w in top)
 return {k:w/total for k,w in top if w>.00001}
def bind(obj,rig,weights):
 obj.parent=rig
 mod=obj.modifiers.new('Ursus | deformation','ARMATURE');mod.object=rig
 groups={name:obj.vertex_groups.new(name=name) for name in guide}
 for i,d in enumerate(weights):
  if isinstance(d,str):groups[d].add([i],1,'REPLACE')
  else:
   for key,w in d.items():groups[key].add([i],w,'REPLACE')
def color(rgb):return tuple((c/255)**2.2 for c in rgb)
def shading(obj,colors,mat,smooth_shading=True):
 attr=obj.data.color_attributes.new(name='Pelt',type='FLOAT_COLOR',domain='POINT')
 obj.data.color_attributes.active_color=attr
 for a,c in zip(attr.data,colors):a.color=(*c,1)
 for face in obj.data.polygons:face.use_smooth=smooth_shading
 obj.data.materials.append(mat)
def material(name,roughness=.85):
 m=bpy.data.materials.new(name);m.use_nodes=True
 nodes=m.node_tree.nodes
 p=nodes.get('Principled BSDF')
 p.inputs['Roughness'].default_value=roughness
 p.inputs['Base Color'].default_value=(1,1,1,1)
 m.diffuse_color=(1,1,1,1)
 return m
def fur_color(p,n):
 x,ny,z=p;y=-ny;u=abs(x)
 a=sin(13*y+6*x+11*z)*.022+sin(27*z-14*x+11*y)*.024+sin(38*y+9*z+17*x)*.016
 b=(54,35,26)
 silver=smooth((z-.42)/.93)*(.77+.35*bell((y-.485)/.32)-.25*smooth((y-.72)/.23))
 silver*=1-.34*bell((y-.746)/.087)
 c=[mix(k,h,clamp(silver+a)) for k,h in zip(b,(146,111,75))]
 if y>.783 and z>.683:
  eye=bell((u-.136)/.065)*bell((y-1.191)/.111)*bell((z-1.075)/.056)
  stripe=smooth((y-1.111)/.289)*smooth((1.16-z)/.124)
  brows=.41*bell((u-.129)/.068)*bell((y-1.217)/.067)*bell((z-1.153)/.042)
  c=[mix(mix(k,h,max(stripe,brows)),d,clamp(eye*1.4)) for k,h,d in zip(c,(159,125,88),(41,28,20))]
 shade=clamp(.86+.165*n.z+.17*min(1,z)+a+R.uniform(-.052,.052),.59,1.18)
 return color([v*shade for v in c])
def fiber_length(p):
 z=p.z;f=-p.y
 long=.056+.044*bell((f-.48)/.39)+.016*bell((f+.75)/.17)
 long*=.12+.88*smooth((z-.167)/.475)
 long*=1-.862*smooth((f-.839)/.342)
 return long

def fur_texture():
 # Seamless clumped underfur, a shorter guard layer, irregular root spacing
 # and fine guard hairs. Warp every layer in the same direction as the comb.
 n=512
 rng=np.random.default_rng(222)
 y,x=np.mgrid[:n,:n].astype(float)
 def sample(src,u,w):
  i=np.floor(u).astype(int);j=np.floor(w).astype(int)
  t=u-i;s=w-j
  a,b=src.shape
  return mix(mix(src[j%a,i%b],src[j%a,(i+1)%b],t),mix(src[(j+1)%a,i%b],src[(j+1)%a,(i+1)%b],t),s)
 def layer(wn,hn,u=x,w=y):return sample(rng.normal(size=(hn,wn)),u*wn/n,w*hn/n)
 warp=layer(9,6)*5.4+layer(15,8)*2.8+layer(25,12)*1.65
 warp+=sin(pi/3)*np.sin(tau*y/n*5)
 u=x+warp
 v=y+layer(12,6)*3.5
 broad=layer(44,10,u,v)
 fine=layer(322,30,u,v)
 tuft=layer(83,22,u,v)
 center=layer(161,15,u,v)
 color=np.clip(.819+.062*broad+.065*center+.076*tuft+.136*fine+.031*layer(n,n),.37,1.)
 rgba=np.stack([color,color,color,np.ones_like(color)],axis=-1)
 texture=bpy.data.images.new('Bear | directional undercoat',width=n,height=n)
 texture.pixels.foreach_set((rgba**2.2).astype(np.float32).ravel())
 texture.update();texture.pack()
 return texture
def comb(obj,tex):
 m=obj.data
 mat=m.materials[0]
 sampler=mat.node_tree.nodes.new('ShaderNodeTexImage')
 sampler.image=tex
 mat.node_tree.links.new(sampler.outputs['Color'],mat.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
 layer=m.uv_layers.new(name='Groom')
 for face in m.polygons:
  z=face.center.z
  front=-face.center.y>=0
  foot=z<.63
  tip=-face.center.y>1.13
  seam=None
  for corner in face.loop_indices:
   p=m.vertices[m.loops[corner].vertex_index].co
   x,y,z=p.x,-p.y,p.z
   if foot:
    angle=atan2(x-math.copysign(.24,x or .001),y-(.427 if front else -.55))
    u=angle*.296;w=z*2.76
   else:
    angle=atan2(x,z-(.98 if y>.82 else .844))
    u=angle*(.457 if tip else .839)+y*(.67 if x>0 else -.67)*(.0 if tip else .74)
    w=(y*3.93 if tip else y*1.86+z*1.47)
   if seam is None:seam=u
   elif abs(u-seam)>.88:
    u+=math.copysign((.296 if foot else .457 if tip else .839)*tau,seam-u)
   layer.data[corner].uv=(u,w)

def coat(ob,rig):
 paint=[];bones=[]
 for vert in ob.data.vertices:
  p=vert.co;paint.append(fur_color(p,vert.normal));bones.append(skin(p))
 bind(ob,rig,bones);shading(ob,paint,material('Undercoat'))
 comb(ob,fur_texture())
 ob.data.calc_loop_triangles()
 pos=[];faces=[];inks=[];weights=[]
 # Smoothly interpolated normals keep hair direction continuous between facets.
 for tri in ob.data.loop_triangles:
  a,b,c=[ob.data.vertices[i] for i in tri.vertices]
  density=tri.area*(2450 if -a.co.y>.86 else 1740)
  for _ in range(int(density+R.random())):
   u=R.random();v0=R.random()
   if u+v0>1:u,v0=1-u,1-v0
   p=a.co*(1-u-v0)+b.co*u+c.co*v0
   length=fiber_length(p)*R.uniform(.73,1.23)
   if length<.017:continue
   n=(a.normal*(1-u-v0)+b.normal*u+c.normal*v0).normalized()
   x,ny,z=p;f=-ny
   curl=sin(z*33+11*ny-14*x)*.153+.083*sin(15*ny-24*z)
   flow=v(.22*sin(11*ny+5*x)+R.uniform(-.19,.19),-.88*smooth(z/.972)+curl,-.802+.33*n.z+R.uniform(-.17,.17))
   tangent=(flow-n*flow.dot(n)).normalized()
   width=R.uniform(.046,.096)*length+.002
   cross=tangent.cross(n).normalized()
   side=(cross+n*R.uniform(-.27,.27)).normalized()*width
   root=p-n*.002
   tip=p+(tangent*.877+n*R.uniform(.191,.475)+cross*R.uniform(-.124,.124))*length
   middle=root.lerp(tip,.53)+n*.087*length
   verts=[root-side,root+side,middle-side*.58,middle+side*.58,tip]
   k=len(pos);pos.extend(verts)
   faces.extend([(k,k+2,k+1),(k+1,k+2,k+3),(k+2,k+4,k+3)])
   base=fur_color(p,n)
   light=R.uniform(.568,.976)
   silver=R.uniform(1.02,1.35)+(.6 if R.random()<.068 else 0)
   for lum in [.75,.82,.96,1.04,silver]:inks.append(tuple(clamp(i*light*lum) for i in base))
   weights.extend([skin(p)]*5)
 obj=mesh('BearCoat',pos,faces)
 bind(obj,rig,weights);shading(obj,inks,material('Guard hairs'))
 return obj


def pores(obj):
 # Dimpled rhinarium and subtle wet surface microstructure. UVs point
 # along the curved bridge. Eyeballs remain smooth away from the nose.
 n=192
 rng=np.random.default_rng(937)
 m=obj.data
 noise=rng.normal(scale=.24,size=(n,n))
 for _ in range(2):noise=(noise*3+sum(np.roll(noise,t,a) for a in [0,1] for t in [-1,1]))/7
 dx=noise-np.roll(noise,1,1);dy=noise-np.roll(noise,1,0)
 rgba=np.stack([.5+dx,.5+dy,np.sqrt(1-dx**2-dy**2),np.ones_like(dx)],axis=-1)
 image=bpy.data.images.new('Bear | nasal leather',width=n,height=n)
 image.colorspace_settings.name='Non-Color';image.pixels.foreach_set(rgba.astype(np.float32).ravel());image.update();image.pack()
 mat=m.materials[0];nodes=mat.node_tree.nodes
 sampler=nodes.new('ShaderNodeTexImage')
 sampler.image=image
 normal=nodes.new('ShaderNodeNormalMap')
 mat.node_tree.links.new(sampler.outputs['Color'],normal.inputs['Color'])
 mat.node_tree.links.new(normal.outputs['Normal'],nodes['Principled BSDF'].inputs['Normal'])
 layer=m.uv_layers.new(name='Nose')
 for face in m.polygons:
  nose=face.center.y<-1.41 and face.center.z>.874
  for ic in face.loop_indices:
   p=m.vertices[m.loops[ic].vertex_index].co
   layer.data[ic].uv=(p.x*14,(p.z+p.y*.64)*14) if nose else (0,0)

def detail(rig):
 class Layer:
  def __init__(self):self.p=[];self.f=[];self.w=[];self.c=[]
  def stamp(self,name,c,noise=.08):
   for i in range(len(self.c),len(self.p)):
    brightness=R.uniform(1-noise,1+noise)
    rgb=c(self.p[i]) if callable(c) else c
    self.c.append(color(tuple(k*brightness for k in rgb)));self.w.append(name)
  def sphere(self,name,c,pos,scale,q=Q(),n=18,m=12):
   ellipsoid(self.p,self.f,pos,scale,q,n,m)
   self.stamp(name,c)
  def line(self,name,c,points,radii,n=9):
   tangent=(points[-1]-points[0]).normalized()
   side=tangent.cross(X if abs(tangent.x)<.89 else Z).normalized()
   axis=side.cross(tangent).normalized()
   circle_mesh(self.p,self.f,[lambda a,pt=pt,r=r:pt+(side*cos(a)+axis*sin(a))*r for pt,r in zip(points,radii)],n)
   self.stamp(name,c)
  def build(self,name,roughness):
   o=mesh(name,self.p,self.f);bind(o,rig,self.w);shading(o,self.c,material(name+' | finish',roughness))
 skinpart=Layer();wet=Layer();claw=Layer();plume=Layer()
 H='Head';J='Jaw';dark=(32,22,18);black=(11,8,6)
 # The soft lip line is separate from the fur of the chin.
 loft(skinpart.p,skinpart.f,[(1.065,.751,.845,.121),(1.17,.728,.837,.135),(1.301,.737,.822,.119),(1.386,.75,.825,.095),(1.434,.784,.813,.051)],21)
 skinpart.stamp(J,lambda p:[mix(a,b,smooth((-p.y-1.13)/.277)) for a,b in zip((67,44,30),(163,119,83))])
 wet.sphere(H,(48,24,22),v(0,1.257,.837),(.129,.18,.021))
 wet.sphere(J,(42,20,17),v(0,1.268,.817),(.121,.17,.021))
 wet.sphere(J,(127,62,62),v(0,1.299,.836),(.078,.112,.014))
 for s,d in sides:
  skinpart.line(H,(57,36,27),[v(s*.093,1.416,.846),v(s*.128,1.37,.851),v(s*.14,1.314,.86),v(s*.147,1.228,.872),v(s*.172,1.17,.874)],[.012,.02,.025,.021,.011])
  wet.line(J,(53,31,25),[v(s*.054,1.416,.808),v(s*.095,1.376,.806),v(s*.114,1.286,.822),v(s*.132,1.181,.819),v(s*.137,1.13,.819)],[.01,.016,.014,.014,.006])
  for i in range(5):
   wet.line(H,(214,196,158),[v(s*(.073+.004*i),1.38-i*.036,.843),v(s*.082,1.377-i*.036,.812-(.013 if i==0 else 0))],[.015,.004],10)
  wet.line(J,(194,169,124),[v(s*.059,1.391,.816),v(s*.062,1.397,.843)],[.012,.002])
  # Dark leather eyelids and amber iris with a small corneal catchlight.
  c=v(s*.137,1.156,1.077)
  outer=v(s*.64,.77,.013).normalized()
  a=Q(.0,.18*s,.664*s)
  skinpart.sphere(H,(39,26,19),c,(.046,.023,.028),a)
  wet.sphere(H,(20,13,9),c+outer*.009,(.029,.028,.023),a)
  wet.sphere(H,(75,41,17),c+outer*.031,(.017,.008,.015),a)
  wet.sphere(H,(8,6,5),c+outer*.036,(.011,.007,.012),a)
  wet.sphere(H,(206,207,195),c+outer*.042+v(-.004,0,.009),(.004,.002,.003),a,n=9,m=6)
  skinpart.sphere('Lid'+d,(60,43,31),c+a@v(0,.018,.029),(.033,.018,.017),a,n=15,m=8)
  # Eyelids hug the orbital socket and leave a narrow, shaded opening.
  for side in [-1,1]:
   lid=[]
   for i in range(9):
    t=pi*i/8
    lid.append(c+a@v(.033*cos(t),.013+.017*sin(t),side*.014*sin(t)+.004*s*cos(t)))
   skinpart.line('Lid'+d if side==1 else H,(38,26,19),lid,[.004,.005,.006,.006,.006,.006,.006,.005,.004],8)
  # Cupped, fur-edged pinnae with dark interiors and a small cartilage ridge.
  center=v(s*.224,.901,1.26)
  rot=Q(.114,.32*s,.49*s)
  def cup(a,r,depth):return center+rot@v(.093*cos(a)*r,depth*(1+.16*cos(3*a)),.111*sin(a)*r*(1+.078*cos(2*a)))
  circle_mesh(skinpart.p,skinpart.f,[lambda a,r=r,h=h:cup(a,r,h) for r,h in [(.02,-.042),(.63,-.037),(.91,-.011),(1,.021),(.92,.055),(.78,.06),(.68,.047),(.48,.019),(.02,.007)]],25)
  skinpart.stamp('Ear'+d,lambda p:((48,31,21) if (p-center).length<.083 else (110,82,54)))
  for i in range(118):
   angle=tau*R.random()
   p=cup(angle,R.uniform(.66,.96),R.uniform(.039,.066))
   plume.line('Ear'+d,(122,89,61),[p,p+rot@v(cos(angle)*.017,-.017,.022*sin(angle))],[.004,.0007],3)
  for i in range(19):
   p=v(s*R.uniform(.127,.145),R.uniform(1.305,1.41),R.uniform(.875,.923))
   skinpart.sphere(H,(86,62,45),p,(.005,.005,.005),n=6,m=4)
   if i%2==0:
    plume.line(H,(155,127,94),[p,p+v(s*.048,.017,.008),p+v(s*R.uniform(.079,.11),.033,-.014)],[.0013,.0008,.00016],3)
  for front in [True,False]:
   bone=('FrontPaw' if front else 'HindPaw')+d
   y=.544 if front else -.57
   skinpart.sphere(bone,(50,37,30),v(s*.24,y-.016,.026),(.094,.094,.027),n=14,m=7)
   for i in range(-2,3):
    x=s*(.24+i*.043);f=y+.164-.014*i*i
    skinpart.sphere(bone,(30,24,22),v(x,f-.038,.026),(.022,.036,.026),n=8,m=5)
    claw.line(bone,(92,78,63),[v(x,f,.089),v(x,f+.032,.091),v(x+i*.001,f+.054,.078),v(x+i*.002,f+.072,.049),v(x+i*.002,f+.077,.027)],[.016,.014,.011,.006,.001],10)
 # Rhinarium: arched top, angular underside with raised nostril edges.
 loft(wet.p,wet.f,[(1.414,.913,1.01,.073),(1.458,.887,1.023,.099),(1.49,.894,1.014,.096),(1.517,.902,1.003,.078),(1.528,.926,.983,.046)])
 wet.stamp(H,(47,40,36),.18)
 for s in [-1,1]:
  wet.sphere(H,(6,5,5),v(s*.052,1.519,.948),(.025,.007,.012),Q(.1,s*.33,s*.42))
  wet.line(H,(56,47,42),[v(s*.026,1.526,.942),v(s*.043,1.526,.96),v(s*.066,1.515,.966),v(s*.081,1.499,.958)],[.003,.006,.007,.003])
 wet.line(H,(20,16,15),[v(0,1.528,.938),v(0,1.514,.898),v(0,1.469,.851)],[.002,.003,.004])
 for i in range(12):
  x=R.uniform(-.076,.076);z=R.uniform(.936,.991)
  wet.sphere(H,(57,48,43),v(x,1.528-x*x*2.86,z),(.0018,.0018,.0021),n=5,m=4)
 skinpart.build('BearDetails',.813)
 comb(bpy.data.objects['BearDetails'],bpy.data.images['Bear | directional undercoat'])
 wet.build('BearFace',.452)
 pores(bpy.data.objects['BearFace'])
 claw.build('BearClaws',.721)
 plume.build('BearWhiskers',.813)

def solve(a,b,c,u,t,front,s):
 # Recover the elbow or knee with an anatomical pole on either side of
 # the rib cage. The limb never stretches past its measured bind length.
 ab=(b-a).length;bc=(c-b).length
 axis=t-u
 d=clamp(axis.length,abs(ab-bc)+.002,ab+bc-.0005)
 axis.normalize()
 pole=v(.092*s,-1 if front else 1,.066)
 pole=(pole-axis*axis.dot(pole)).normalized()
 along=(ab*ab-bc*bc+d*d)/(2*d)
 h=sqrt(max(0,ab*ab-along*along))
 return u+axis*along+pole*h,u+axis*d
def pose(label,t,tm):
 a=t*tau
 charge=label=='Charge';walk=label=='Walk'
 idle=label=='Idle';leaping=label=='Pounce';maul=label=='Maul'
 flinch=1 if label=='FlinchL' else -1 if label=='FlinchR' else 0
 impact=beat(t,0,.12,.22,1)*flinch
 recoil=sin(10*t)*exp(-4*t)*flinch
 fall=label=='Fall'
 gather=beat(tm,.0,.176,.20,.358) if leaping else 0
 air=beat(tm,.196,.426,.592,.827) if leaping else 0
 land=beat(tm,.644,.806,.856,1.094) if leaping else 0
 pounce=max(0,sin(pi*clamp((tm-.206)/.605))) if leaping else 0
 left=beat(tm,.035,.314,.388,.737) if maul else 0
 right=beat(tm,.717,.94,1.061,1.379) if maul else 0
 lunge=left+right
 shake=(left-right)*sin(28*tm)*.049
 slump=smooth(tm/.72) if fall else 0
 roll=smooth((tm-.143)/.79) if fall else 0
 still=smooth((tm-.831)/.75) if fall else 0
 twitch=(max(0,sin((tm-.88)*22))*exp(-7*max(0,tm-.88))*.069 if fall and tm>.88 else 0)
 breath=sin(a*2) if idle else 0
 step=sin(a-.17)
 beat2=sin(2*a-.42)
 lift=-.014+.008*breath
 sway=0;travel=.0
 tilt=0;bank=0;twist=0
 if walk:
  lift=-.035+.021*beat2
  sway=.047*step
  tilt=.021*cos(2*a+.16);bank=.038*step;twist=.054*cos(a+.11)
 if charge:
  lift=-.078+.078*sin(a-.23)
  sway=.023*sin(a)
  tilt=.133*cos(a+.12);bank=.033*sin(a);twist=.034*cos(a+.31)
 if leaping:
  lift=.39*pounce-.199*gather-.178*land
  tilt=.236*sin(a+.028)*pounce-.04*land
  travel=.05*air-.061*gather
 if maul:
  lift=-.074-.093*lunge
  tilt=-.135*lunge
  sway=.088*(left-right)
  travel=.073*lunge
  bank=.077*(right-left)
  twist=.048*(left-right)
 if flinch:
  travel=-.084*abs(impact);sway=-.116*impact
  tilt=-.092*abs(impact)+.048*abs(recoil)
  bank=.139*impact;twist=-.096*impact
 if fall:
  lift=-.34*slump;tilt=-.19*sin(pi*slump);sway=-.04*slump
 # Transform all joints into world space only after solving leg reach.
 # During the fall this lets the feet tuck before the rib cage rolls over.
 bones={}
 def setpoint(name,point,q):
  bones[name]=(point,q)
 def fk(name,q,offset=v()):
  src=guide[name]
  parent=src[2]
  h,r=bones[parent]
  setpoint(name,h+r@(src[0]-guide[parent][0])+offset,q)
 setpoint('Root',v(),Q())
 pelvis=guide['Pelvis'][0]+v(sway,travel,lift)
 setpoint('Pelvis',pelvis,Q(tilt*.51,bank*.4,-twist))
 fk('Spine',Q(tilt*.87,bank*.6,twist*.43))
 fk('Chest',Q(tilt+.012*breath,bank,twist))
 headYaw=(.247*sin(a-.11)+.096*sin(2*a+.47) if idle else -.068*step if walk else -.039*sin(a+.43) if charge else 0)
 headYaw+=.31*(right-left)+shake-.292*impact+.216*recoil+.116*slump-.465*roll
 pitch=(.047*cos(a+.16)+.031*sin(2*a+.22) if idle else -.125+.041*cos(2*a-.219) if walk else -.204+.094*cos(a-.66) if charge else -.028)
 pitch+=-.55*lunge+.031*shake-.17*air-.23*land+.087*gather+.118*abs(impact)-.163*slump
 headRoll=-.52*bank+.057*sin(a)*idle+.115*recoil+.084*(left-right)-.122*slump
 fk('Neck',Q(pitch*.61-.19*lunge-.071*slump,headRoll*.47,headYaw*.433-.448*roll))
 fk('Head',Q(pitch-.058*lunge,headRoll,headYaw))
 gape=-.077+.009*sin(a*2-.77) if idle else -.061
 if charge:gape=.279+.104*sin(a-.37)
 if maul:gape=.46+.218*sin(2*a-.101)-.25*lunge
 if leaping:gape=.056+.55*air+.339*land
 if flinch:gape=.35*abs(impact)
 if fall:gape=.137*slump+.11*twitch
 fk('Jaw',bones['Head'][1]@Q(-gape))
 for s,d in sides:
  blink=.0
  if idle:blink=beat(t,.283,.304,.316,.347)+beat(t,.827,.843,.85,.871)
  if flinch:blink=beat(t,.023,.156,.236,.53)*(.63+flinch*s*.32)
  if fall:blink=smooth((tm-.33)/.457)
  if maul:blink=lunge*.282
  axis=Q(0,.18*s,.664*s)
  fk('Lid'+d,bones['Head'][1]@axis@Q(-.911*blink)@axis.inverted())
  ear=.19*sin(2*a+s)*idle+.107*sin(a+s)*walk+.229*cos(a+s*.32)*charge
  ear+=.32*(air+lunge)+.47*impact*s+.381*slump
  if idle:ear+=.45*beat(t,.44+s*.24,.481+s*.24,.488+s*.24,.544+s*.24)
  fk('Ear'+d,bones['Head'][1]@Q(ear,s*.47*ear,s*.35*ear))
  for front in [True,False]:
   joint,fore,paw=(['Shoulder','Forearm','FrontPaw'] if front else ['Thigh','Shin','HindPaw'])
   joint+=d;fore+=d;paw+=d
   a0,b0,parent=guide[joint];c0=guide[paw][0]
   ph=(t+(.5 if s<0 else 0)+(.0 if front else .21))%1
   foot=0;up=0;angle=0;adduction=0;scapula=0
   if walk or charge:
    if charge:ph=(t+(.134 if s<0 else 0)+(.493 if front else 0))%1
    stance=.62 if walk else .343
    stride=.321 if walk else .445
    swing=clamp((ph-stance)/(1-stance))
    foot=stride*(1-2*ph/stance) if ph<stance else stride*(-1+2*smooth(swing))
    up=(.118 if walk else .287)*sin(pi*swing)**1.54
    angle=(-.442 if walk else -.79)*sin(tau*swing)*sin(pi*swing)
    adduction=.039*sin(pi*swing)
    scapula=.231*foot
   if leaping:
    if front:
     foot=.614*air-.069*gather+.168*land+.051*s*pounce
     up=.565*air+.043*s*air+.165*land
     angle=.144*air-.072*land
    else:
     foot=-.432*air+.153*land
     up=.376*air+.094*gather+.042*land
     angle=-.66*air
    scapula=.112*foot
   if maul and front:
    phase=(tm if s>0 else tm-.664)
    swipe=beat(phase,-.005,.173,.188,.383)
    reach=beat(phase,.105,.285,.332,.622)
    foot=.333*reach+.044*lunge
    adduction=.174*swipe-.098*reach
    up=.372*swipe+.103*reach
    angle=-.427*swipe-.244*reach
    scapula=.087*reach
   if flinch and front and s*flinch>0:
    up=.157*abs(impact);foot=-.096*abs(impact);adduction=.128*abs(impact);scapula=-.122*abs(impact)
   if fall:
    up=.122*slump+.071*roll+.043*s*roll+.029*s*twitch
    foot=(.314 if front else .243)*slump+s*.188*roll
    adduction=-.141*roll+.022*s*roll
    angle=-.31*roll
   h,r=bones[parent]
   start=h+r@(a0-guide[parent][0])+v(0,scapula,abs(scapula)*.213)
   desired=c0+v(adduction*s,foot,up)
   elbow,ankle=solve(a0,b0,c0,start,desired,front,s)
   setpoint(joint,start,(b0-a0).rotation_difference(elbow-start))
   setpoint(fore,elbow,(c0-b0).rotation_difference(ankle-elbow))
   setpoint(paw,ankle,Q(angle,-.096*adduction*s,s*.064))
 if fall:
  q=Q(.031*still,1.54*roll+.081*twitch,.17*roll)
  base=v(0,-.086,.859+lift)
  floor=max(.42,.85+lift-.089*slump)
  center=v(-.32*roll,-.086,mix(floor,.424,roll)+twitch)
  for key,(p,r) in list(bones.items()):
   if key!='Root':bones[key]=(center+q@(p-base),q@r)
 return bones

def contact_probes(obj):
 # The sides are wider than the feet. Measure the deformed skin as the torso
 # lands. Keep the thickest portion of the side in contact while it rolls.
 pts=np.array([tuple(v.co) for v in obj.data.vertices])
 probes=[]
 groups={g.index:g.name for g in obj.vertex_groups}
 members={}
 for i,vertex in enumerate(obj.data.vertices):
  for w in vertex.groups:members.setdefault(groups[w.group],[]).append((i,w.weight))
 for name,pairs in members.items():
  ids,w=zip(*pairs)
  points=pts[list(ids)]-np.array(guide[name][0])
  probes.append((name,np.array(ids),points,np.array(w)))
 def settle(states):
  heights=np.zeros(len(pts),dtype=float)
  for name,ids,points,weights in probes:
   origin,q=states[name]
   z=np.array(q.to_matrix()[2])
   heights[ids]+=(points@z+origin.z)*weights
  offset=.002-heights.min()
  for key,(origin,q) in list(states.items()):
   if key!='Root':states[key]=(origin+v(0,0,offset),q)
 return settle

def animate(rig):
 settle=contact_probes(bpy.data.objects['BearHide'])
 rig.animation_data_create()
 rest={b.name:b.matrix_local.copy() for b in rig.data.bones}
 local={}
 for name,(_,_,parent) in guide.items():
  local[name]=(rest[parent].inverted()@rest[name] if parent else rest[name]).inverted()
 for label,length in clips.items():
  action=bpy.data.actions.new(label);action.use_fake_user=True
  rig.animation_data.action=action
  previous={}
  for frame in range(length+1):
   states=pose(label,frame/length,frame/60)
   if label=='Fall':settle(states)
   absolute={}
   for name,(p,q) in states.items():
    m=(q@rest[name].to_quaternion()).to_matrix().to_4x4();m.translation=p
    absolute[name]=m;parent=guide[name][2]
    delta=local[name]@(absolute[parent].inverted()@m if parent else m)
    bone=rig.pose.bones[name]
    rot=delta.to_quaternion()
    if name in previous and rot.dot(previous[name])<0:rot.negate()
    previous[name]=rot
    bone.rotation_mode='QUATERNION';bone.rotation_quaternion=rot
    bone.location=delta.translation
    bone.keyframe_insert('rotation_quaternion',frame=frame)
    bone.keyframe_insert('location',frame=frame)
  print('Baked',label,length+1)
 rig.animation_data.action=bpy.data.actions['Idle']
 scene=bpy.context.scene;scene.frame_start=0;scene.frame_end=240;scene.frame_set(0)

if '--export' in sys.argv:
 bpy.ops.wm.open_mainfile(filepath=str(out/'bear.blend'),load_ui=False)
 rig=bpy.data.objects['BearRig']
else:
 bpy.ops.wm.read_factory_settings(use_empty=True)
 scene=bpy.context.scene
 scene.render.fps=60;scene.render.fps_base=1
 rig=armature()
 animal=sculpt()
 coat(animal,rig)
 detail(rig)
 print('sculpt ready')
 if '--preview' not in sys.argv:
  animate(rig)
  scene['Game axis']='Exported +Z forward, +Y up; units in metres'
  scene['Animation notes']='Action editor · 60Hz in place. Pounce landing f48. Maul beats f23 / f61.'
  bpy.ops.object.select_all(action='DESELECT')
  bpy.context.view_layer.objects.active=rig;rig.select_set(True)
  for screen in bpy.data.screens:
   for area in screen.areas:
    if area.type!='VIEW_3D':continue
    space=area.spaces.active
    space.shading.color_type='VERTEX';space.overlay.show_overlays=False
    space.region_3d.view_distance=3.2;space.region_3d.view_location=v(0,.156,.696)
    space.region_3d.view_rotation=(-v(2.72,3.635,.922)).to_track_quat('-Z','Y')
  bpy.context.preferences.filepaths.save_version=0
  bpy.ops.wm.save_as_mainfile(filepath=str(out/'bear.blend'),compress=True)
tmp=cache/'bear-bake.glb'
bpy.ops.export_scene.gltf(filepath=str(tmp),export_format='GLB',export_animations=True,export_extras=True,
    export_animation_mode='ACTIONS',export_frame_range=False,export_frame_step=1,
    export_force_sampling=True,export_skins=True,export_materials='EXPORT',export_vertex_color='ACTIVE')
blob=tmp.read_bytes();g=json.loads(blob[20:20+int.from_bytes(blob[12:16],'little')])
if '--preview' not in sys.argv:
 assert {c['name'] for c in g['animations']}==set(clips)
 for c in g['animations']:
  inputs=[g['accessors'][s['input']] for s in c['samplers']]
  assert max(i['count'] for i in inputs)==clips[c['name']]+1
  assert abs(max(i['max'][0] for i in inputs)-clips[c['name']]/60)<.00001
 os.replace(tmp,out/'bear.glb')
print('Bytes',len(blob))
