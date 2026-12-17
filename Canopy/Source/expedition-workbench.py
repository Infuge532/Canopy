"""Editable Canopy 2.1 performance stage. Run with Blender Python or blender -b -P."""
from pathlib import Path
import bpy, math, json, mathutils
from math import sin,cos,pi
work = Path(__file__).resolve().parent/'cast'
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.fps=60
sc.render.resolution_x=1280
sc.render.resolution_y=720
sc.render.resolution_percentage=100
sc.view_settings.view_transform='AgX'
sc.name='Expedition | 60 fps | hands, camera and atmosphere'
sc.frame_start=1
sc.render.film_transparent=True
def select(o):
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active=o
def ctrl(name):
    o=bpy.data.objects.new(name,None)
    sc.collection.objects.link(o)
    o.empty_display_type='ARROWS'
    o.empty_display_size=.054
    o.rotation_mode="ZXY"
    return o
def material(name,hex,metal=0):
    m=bpy.data.materials.new(name);m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    m.diffuse_color=(*[((hex>>s&255)/255)**2.2 for s in (16,8,0)],1)
    p.inputs['Base Color'].default_value=m.diffuse_color
    p.inputs['Metallic'].default_value=metal
    p.inputs['Roughness'].default_value=.51
    return m
rubber=material('Graphite rubber',0x262924)
clay=material('Moss ceramic',0x736c45,.18)
gold=material('Traffic ochre',0xe99735,.2)
linen=material('Ash stencil',0xddd7bf)
dark=material('Gunmetal grey',0x404745,.55)
glove=material('Palm proxy | fitted in engine',0x514939)
bpy.ops.object.camera_add(rotation=(pi/2,0,0))
sc.camera=bpy.context.object
sc.camera.data.lens=15.92
sc.camera.data.clip_start=.012
bpy.ops.object.light_add(type='AREA',location=(.05,0,.85))
bpy.context.object.data.energy=23
bpy.context.object.data.shape='DISK'
bpy.context.object.data.size=1
bpy.ops.object.light_add(type='AREA',location=(-.8,.8,.3))
bpy.context.object.data.energy=9
def piece(node,name,pos,size,mat,style='cube',angle=0):
    if style=='cube':bpy.ops.mesh.primitive_cube_add(size=2)
    elif style=='orb':bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16,radius=1)
    elif style=='ring':bpy.ops.mesh.primitive_torus_add(major_radius=1,minor_radius=.035,major_segments=48,minor_segments=8)
    else:bpy.ops.mesh.primitive_cylinder_add(vertices=48,radius=1,depth=2)
    o=bpy.context.object;o.name=name;o.parent=node
    o.location=pos;o.scale=size;o.rotation_euler.z=angle
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if style=='cube' or style=='disc':
        m=o.modifiers.new('Soft seam','BEVEL');m.width=min(size)*.42;m.segments=3
        bpy.ops.object.modifier_apply(modifier=m.name)
        m=o.modifiers.new('Weighted light','WEIGHTED_NORMAL')
        bpy.ops.object.modifier_apply(modifier=m.name)
    for p in o.data.polygons:p.use_smooth=True
    o.data.materials.append(mat)
    return o
# Original graphic game tokens. Front of the adhesive disc is +Z in Blender.
ball=ctrl('01 / Ochre  •  timed')
disc=ctrl('02 / Slate  •  adhesive')
piece(ball,'Ovoid',(0,0,0),(.053,.053,.061),clay,'orb')
for z,r in [(-.033,.046),(-.016,.052),(.016,.052),(.033,.046)]:
    piece(ball,'Overmould',(0,0,z),(r,r,r),rubber,'ring')
piece(ball,'Belt',(0,0,0),(.054,.054,.012),dark,'disc')
for i in range(16):
    a=i*pi/8
    piece(ball,'Index',(.054*cos(a),.054*sin(a),0),(.001,.004,.007 if i%4==0 else .003),linen if i%4 else gold,'cube',a)
for z in [-.046,.046]:
    piece(ball,'Amber band',(0,0,z),(.037,.037,.005),gold,'disc')
piece(disc,'Edge',(0,0,0),(.073,.073,.021),rubber,'disc')
piece(disc,'Inset',(0,0,.019),(.065,.065,.008),dark,'disc')
piece(disc,'Ochre trim',(0,0,.027),(.049,.049,.047),gold,'ring')
piece(disc,'Badge',(0,0,.028),(.035,.035,.004),clay,'disc')
for i in range(12):
    a=i*pi/6
    piece(disc,'Trim',(.069*cos(a),.069*sin(a),0),(.006,.009,.017),clay if i%3 else gold,'cube',a)
for i in [-1,0,1]:
    piece(disc,'Insignia',(i*.012,0,.032),(.003,.009 if i else .02,.001),linen)
def bake_shape(node):
    data=[]
    for o in node.children:
        m=o.data;m.calc_loop_triangles()
        one={'mat':o.data.materials[0].name,'v':[],'n':[],'i':[]}
        unique={}
        for tri in m.loop_triangles:
            for j in tri.loops:
                v=m.vertices[m.loops[j].vertex_index].co
                n=m.corner_normals[j].vector
                p=o.matrix_local@v;t=o.matrix_local.to_3x3()@n
                key=tuple(round(x,5) for x in (p.x,p.z,-p.y,t.x,t.z,-t.y))
                if key not in unique:
                    unique[key]=len(unique);one['v'].extend(key[:3]);one['n'].extend(key[3:])
                one['i'].append(unique[key])
        data.append(one)
    return data
bpy.context.view_layer.update()
out={'fps':60,'models':[bake_shape(ball),bake_shape(disc)],'takes':{}}
left=ctrl('Wrist.L');right=ctrl('Wrist.R');body=ctrl('Eye | relative height, pan and roll')
for hand,d in [(left,-1),(right,1)]:
    piece(hand,'Glove',(0,.036,0),(.043,.069,.025),glove,'orb')
    piece(hand,'Thumb',(-.039*d,.045,.01),(.019,.042,.016),glove,'orb')
    for k in range(4):
        piece(hand,'Finger',((k-1.5)*.02,.092-abs(1.5-k)*.006,-.012),(.012,.038,.013),glove,'orb')
def place(o,p):
    x,y,z,u,v,w=p[:6]
    o.location=(x,-z,y)
    o.rotation_euler=(u,-w,v)
    for attr in ['location','rotation_euler']:o.keyframe_insert(data_path=attr)
    if len(p)>6:
        o['grip']=p[6];o.keyframe_insert(data_path='["grip"]')
def hidden(n):return (n*.26,-.55,-.18,-1.06,.12*n,.1*n,.38)
L=hidden(-1);R=hidden(1)
rest=(-.19,-.203,-.393,-1.19,-.36,-.42,.42)
high=(-.162,-.115,-.488,-1.38,-.53,-.49,.28)
ready=(.183,-.148,-.306,-1.05,.26,.48,.63)
B=(.119,-.113,-.371,.16,.25,.16)
S=(.119,-.109,-.372,1.31,-.2,-.17)
E=(0,0,0,0,0,0)
# Frame, left, right, marker, eye. Wrist pivots match the game's scanned gloves.
base=1
ranges=[]
def take(name,rows,obj=ball):
    global base
    sc.timeline_markers.new(name,frame=base)
    end=base+rows[-1][0];ranges.append((name,base,end,obj))
    for row in rows:
        f,l,r,p,eye=row
        sc.frame_set(base+f)
        for node,s in [(left,l),(right,r),(obj,p),(body,eye)]:place(node,s)
        other=disc if obj==ball else ball
        place(other,(0,0,1,0,0,0))
    base=end+1
for obj,pose,label in [(ball,B,'Orb'),(disc,S,'Disc')]:
    def follow(p):return (*p,*pose[3:])
    take('Draw'+label,[
        (0,L,R,follow((.26,-.49,-.19)),E),
        (8,(-.26,-.296,-.31,-1.21,-.3,-.55,.51),(.34,-.367,-.208,-1.12,.33,.17,.74),follow((.289,-.312,-.25)),E),
        (19,(-.071,-.174,-.394,-1.11,-.33,-.52,.36),(.142,-.139,-.334,-.98,.31,.37,.74),follow((.083,-.108,-.4)),E),
        (25,(-.092,-.146,-.392,-1.19,-.43,-.4,.51),(.168,-.13,-.325,-1.05,.35,.55,.7),follow((.106,-.09,-.389)),E),
        (34,rest,ready,pose,E)],obj)
take('Aim',[(0,rest,ready,B,E),(10,(-.145,-.126,-.432,-1.28,-.43,-.52,.31),(.233,-.137,-.276,-.87,.56,.36,.75),(.174,-.096,-.338,.29,.55,-.23),E),
 (22,high,(.296,-.08,-.229,-.75,.6,.25,.76),(.234,-.037,-.282,.41,.63,-.51),E)])
take('Cast',[(0,high,(.296,-.08,-.229,-.75,.6,.25,.76),(.234,-.037,-.282,.41,.63,-.51),E),
 (6,(-.21,-.147,-.443,-1.12,-.31,-.38,.28),(.31,.041,-.157,-.57,.81,.15,.68),(.258,.092,-.203,.55,.75,-.69),E),
 (11,rest,(.186,.068,-.377,-1.22,.44,.15,.58),(.127,.106,-.452,.6,.5,-.6),E),
 (14,rest,(.073,-.001,-.525,-1.63,.55,-.19,.06),(.039,.022,-.617,.38,.4,-.12),E),
 (19,rest,(-.036,-.103,-.53,-1.95,.39,-.51,.13),(0,.2,-1,0,0,0),E),
 (28,(-.21,-.222,-.33,-1.3,-.41,-.51,.41),(.034,-.183,-.461,-1.75,.4,-.42,.28),(0,.2,-1,0,0,0),E),(41,L,R,(0,.2,-1,0,0,0),E)])
take('Set',[(0,rest,ready,S,E),(7,high,(.213,-.138,-.29,-1.06,.31,.46,.6),(.145,-.119,-.367,1.44,-.05,.16),E),
 (17,high,(.038,-.054,-.516,-1.04,.26,.27,.4),(.009,-.019,-.601,1.58,0,.01),E),
 (22,high,(.025,-.048,-.528,-1.15,.23,.11,.21),(0,-.01,-.61,1.57,0,0),E),
 (29,rest,(.112,-.104,-.407,-1.28,.29,.16,.15),(0,-.01,-.61,1.57,0,0),E),(41,L,R,(0,-.01,-.61,1.57,0,0),E)],disc)
def shield(f,d):
    k=sin(2*pi*f/84+.52*d)
    t=sin(4*pi*f/84+.24*d)
    return (d*(.178+.037*k),-.077+.064*t,-.33-.063*k,-1.09+.31*t,d*(.53+.24*k),d*(.39+.27*t),.24+.13*(1+t))
off=(0,0,1,0,0,0)
def sway(f):
    q=2*pi*f/84
    j=sin(q+.5)
    return (.044*j,.025*cos(q),.033*sin(2*q),.046*cos(2*q),.055*j,.107*cos(q+.25))
take('Brace',[(0,L,R,off,(0,1.31,0,-.49,0,0)),(7,high,ready,off,(0,1,0,-.42,-.024,-.084)),(15,shield(6,-1),shield(-10,1),off,(0,.18,0,.073,.081,.19)),(20,shield(4,-1),shield(-7,1),off,(0,-.056,0,-.086,.074,.25)),(28,shield(0,-1),shield(0,1),off,sway(0))])
take('Resist',[(f,shield(f,-1),shield(f,1),off,sway(f)) for f in range(0,85,7)])
# Billboard turbulence, illumination, debris and ground ring share one exposure.
fx=[ctrl(n) for n in ('FX / Incandescence','FX / Drift','FX / Ring','FX / Scattering')]
for name,o in zip(('Flash','Smoke','Roll','Flecks'),fx):
    piece(o,name,(0,0,0),(1,1,1),gold if o==fx[0] else dark,'orb' if o!=fx[2] else 'ring')
    place(o,off)
sc.frame_set(base-1)
for o in fx:
    o.scale=(.001,)*3;o.keyframe_insert(data_path='scale')
sc.timeline_markers.new('Bloom | optical timing',frame=base)
for f,fire,light,width,smoke,opacity,y,ring,alpha,travel,fall in [
(0,.19,1,.03,.11,.12,0,.01,.26,.01,0),(3,.92,1,.29,.45,.49,.08,.24,.55,.15,.01),(7,1,.61,.54,.78,.71,.17,.61,.29,.33,.04),
(15,.87,.23,.79,1,.77,.37,.93,.09,.62,.14),(26,.61,.05,.98,1.17,.66,.65,1,0,.84,.33),(41,.16,0,1.13,1.28,.51,1.03,1,0,.95,.64),
(58,0,0,1.17,1.46,.39,1.46,1,0,1,1),(88,0,0,1.18,1.74,.23,2.02,1,0,1.02,1.69),(133,0,0,1.2,2.02,.074,2.82,1,0,1.05,3),(166,0,0,1.2,2.18,0,3.35,1,0,1.07,4.3)]:
    sc.frame_set(base+f)
    for o,r,a,l in zip(fx,(fire,smoke,ring,travel),(light,opacity,alpha,fall),(width,y,0,0)):
        o.scale=(max(r,.0001),)*3;o.location=(0,5,l)
        o['strength']=a
        for prop in ('scale','location','["strength"]'):o.keyframe_insert(data_path=prop)
for o in [left,right,body,disc,ball]:place(o,off)
sc.frame_end=base+166
def sample(o):
    x,z,y=o.location;u,w,v=o.rotation_euler
    return [x,y,-z,u,v,-w]+([o.get('grip',0)] if o in (left,right) else [])
def tidy(row):return [round(x,5) for x in row]
for name,start,end,o in ranges:
    frames=[]
    for f in range(start,end+1):
        sc.frame_set(f);frames.append(tidy(sample(left)+sample(right)+sample(o)+sample(body)))
    out['takes'][name]=frames
out['bloom']=[]
for f in range(base,base+167):
    sc.frame_set(f)
    out['bloom'].append(tidy([v for o in fx for v in [o.scale.x,o['strength'],o.location.z]]))
(work/'Expedition.json').write_text(json.dumps(out,separators=(',',':')))
sc.frame_set(33)
select(right)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(work/'Expedition.blend'),compress=True)
print('Baked',sc.frame_end,'frames')
