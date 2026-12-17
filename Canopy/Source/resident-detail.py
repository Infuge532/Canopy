"""Canopy studio detail stage. Run from villager-workbench.py, geometry and data maps only.
The digit patches are registered to the supplied Resident topology. All points are
transported with both of the palm keys, including the separate distal edges.
"""
import bpy, math, random
import numpy as np
from math import pi, sin, cos
from mathutils import Vector
from mathutils.bvhtree import BVHTree
obj=bpy.data.objects
resident=obj['Resident']
source=resident.data
skin_tree=BVHTree.FromPolygons([v.co for v in source.vertices],[tuple(f.vertices) for f in source.polygons])
rng=random.Random(73319)
noise=np.random.default_rng(1905)
def surface(label,verts,faces,tints,uv,groups,mat):
    data=bpy.data.meshes.new(label)
    data.from_pydata(verts,[],faces); data.update()
    o=bpy.data.objects.new(label,data);scene.collection.objects.link(o);o.parent=rig
    o['canopyPortrait']=True;o['detailRange']='near'
    data.polygons.foreach_set('use_smooth',np.ones(len(faces),dtype=bool))
    layer=data.uv_layers.new(name='Fine detail')
    loop_idx=np.array([v.vertex_index for v in data.loops])
    layer.data.foreach_set('uv',np.asarray(uv,dtype='f')[loop_idx].flatten())
    colors=data.color_attributes.new(name='Pigment',type='FLOAT_COLOR',domain='POINT')
    colors.data.foreach_set('color',np.asarray(tints,dtype='f').flatten())
    for b in rig.data.bones:
        g=o.vertex_groups.new(name=b.name)
        if b.name in groups:g.add(groups[b.name],1,'REPLACE')
    mod=o.modifiers.new('Shared resident skeleton','ARMATURE');mod.object=rig
    data.materials.append(mat)
    return o
def pigment(label,roughness):
    mat=bpy.data.materials.new(label+' | Canopy')
    mat.use_nodes=True
    tree=mat.node_tree
    bs=tree.nodes.get('Principled BSDF')
    vc=tree.nodes.new('ShaderNodeVertexColor');vc.layer_name='Pigment';vc.location=(-330,210)
    tree.links.new(vc.outputs['Color'],bs.inputs['Base Color'])
    bs.inputs['Roughness'].default_value=roughness
    return mat
# Existing nail bed edge loops, in distal to proximal order. The mirrored
# homologues are resolved geometrically and checked against the same topology.
beds=[
 [[7066,7068,7067],[6158,6167,6159],[6162,6166,6161],[6911,6912,6910],[6163,6156,6160]],
 [[7105,7107,7106],[6350,6359,6351],[6354,6358,6353],[6950,6951,6949],[6355,6348,6352]],
 [[7144,7146,7145],[6542,6551,6543],[6546,6550,6545],[6989,6990,6988],[6547,6540,6544]],
 [[7183,7185,7184],[6734,6743,6735],[6738,6742,6737],[7028,7029,7027],[6739,6732,6736]],
 [[6862,6855,6863],[6856,6865,6857],[6860,6864,6859],[6861,6854,6858],[6776,6769,6772]]]
def build_nails():
    sheets=source.shape_keys.key_blocks
    def coords(key):return np.array([v.co[:] for v in sheets[key].data])
    basis=coords('Basis')
    frames=[basis,coords('PalmL'),coords('PalmR')]
    points=[[],[],[]];faces=[];uv=[];colors=[];groups={'HandL':[],'HandR':[]}
    for sign in [-1,1]:
        for bed in beds:
            ids=np.asarray(bed)
            if sign==-1:
                opposite=basis[ids]*[-1,1,1]
                ids=np.stack([np.sum((basis-pt)**2,axis=1).argmin() for pt in opposite.reshape(-1,3)]).reshape(ids.shape)
                assert np.max(abs(basis[ids]-opposite))<.00006
            start=len(uv)
            for row,t in enumerate([0,.075,.19,.25,.375,.5,.625,.75,.89,.97,1]):
                for col in range(7):
                    u=(col-3)/3
                    tc=t+.038*u*u*(1-2*t)
                    uc=u*(1-.088*(2*t-1)**4)
                    a=min(3,int(tc*4));b=int(uc>=0)
                    ty=tc*4-a;tx=uc+1-b
                    weights=np.array([(1-tx)*(1-ty),tx*(1-ty),tx*ty,(1-tx)*ty])
                    q=ids[[a,a,a+1,a+1],[b,b+1,b+1,b]]
                    for dst,frame in zip(points,frames):
                        corners=frame[q]
                        pos=weights@corners
                        side=(corners[1]-corners[0])*(1-ty)+(corners[2]-corners[3])*ty
                        along=(corners[3]-corners[0])*(1-tx)+(corners[2]-corners[1])*tx
                        n=np.cross(side,along)*sign;n/=max(1e-12,np.linalg.norm(n))
                        rise=.00017+.00028*(1-u*u)*sin(pi*t)+.00011*(1-t)
                        dst.append(list(pos+n*rise))
                    free=max(0,1-8*t)
                    moon=max(0,1-abs(t-.87)*9-u*u*1.2)
                    shade=.93+.055*cos(u*3)+.023*sin(col*1.23)
                    tone=np.array([.591,.349,.269])+np.array([.161,.284,.198])*free+np.array([.061,.091,.069])*moon
                    colors.append((*np.clip(tone*shade,0,1),1));uv.append(((u+1)/2,t))
                    i=len(uv)-1;groups['HandR' if sign==1 else 'HandL'].append(i)
                    if row and col:
                        quad=(i-8,i-7,i,i-1)
                        faces.append(quad if sign==1 else quad[::-1])
    mat=pigment('Natural nail beds',.375)
    o=surface('Fingernails',points[0],faces,colors,uv,groups,mat)
    o.shape_key_add(name='Basis')
    for name,q in zip(('PalmL','PalmR'),points[1:]):
        key=o.shape_key_add(name=name,from_mix=False)
        key.data.foreach_set('co',np.array(q,dtype='f').flatten())
    o['digits']=10
build_nails()

# A soft perimeter of irregular vellus hair below the big texture cards,
# plus longer single fibres following real surface contours on the crown.
def fibres(label):
    hair=obj[label]
    geo=hair.data
    strands=BVHTree.FromPolygons([v.co for v in geo.vertices],[tuple(f.vertices) for f in geo.polygons])
    verts=[];faces=[];colors=[];uv=[]
    dye=(.038,.024,.015)
    origin=Vector((0,.009,1.628))
    def strand(points,width,tone):
        start=len(verts)
        for j,p in enumerate(points):
            t=j/(len(points)-1)
            axis=points[min(len(points)-1,j+1)]-points[max(j-1,0)]
            out=(p-origin).normalized()
            w=axis.cross(out).normalized()*width*(1-.96*t**1.64)
            v=(.59+.48*t)*tone
            for s in (-1,1):
                verts.append(tuple(p+w*s));uv.append(((s+1)/2,t))
                colors.append((v*dye[0],v*.958*dye[1],v*.91*dye[2],1))
            if j:
                i=start+2*j;faces.append((i-2,i-1,i+1,i))
    for j in range(82):
        az=(j-41)*.034+rng.uniform(-.011,.011)
        depth=abs(az)/1.41
        h=1.665-.049*depth**2+.003*sin(az*11)-.006*cos(az*4.3)+rng.uniform(-.003,.003)
        if label=='Twist':h+=.007
        if label=='Pony':h+=.004
        radial=Vector((sin(az),-cos(az),0))
        base,n,_,_=skin_tree.ray_cast(Vector((0,.009,h))+radial*.16,-radial,.145)
        if base is None:continue
        along=Vector((cos(az),sin(az),0))
        target=base+Vector((0,.009,.021))+along*(.009*az+.006)
        tip,_,_,distance=strands.find_nearest(target)
        if distance>.033:continue
        for _ in range(3):
            shift=along*rng.uniform(-.0021,.0021)+Vector((0,0,rng.uniform(-.003,.002)))
            root=base+shift-n*.0014
            end=tip+shift+n*.001
            bend=n*rng.uniform(.0015,.0044)+along*rng.uniform(-.0013,.0013)
            strand([root.lerp(end,t)+bend*sin(t*pi) for t in (0,.2,.46,.72,1)],rng.uniform(.00018,.00046),rng.uniform(.48,1.23))
    candidates=[f for f in geo.polygons if f.center.z>1.634 and (f.center-origin).length>.083]
    for _ in range(66):
        face=rng.choice(candidates)
        anchor=face.center
        radial=(anchor-origin).normalized()
        tangent=Vector((.16,1,-.24))
        if label=='Wave':tangent=Vector((.83,.36,-.42))
        if label=='Twist':tangent=Vector((.52,.34,.52))
        tangent=(tangent-radial*tangent.dot(radial)).normalized()
        side=tangent.cross(radial)
        for _ in range(3):
            pts=[]
            length=rng.uniform(.012,.036);arch=rng.uniform(.002,.0052);bias=rng.uniform(-.003,.003)
            for j in range(6):
                t=j/5
                q=anchor+tangent*(length*t)+side*(bias+.0017*sin(3.9*t))
                pts.append(q+radial*(arch*sin(pi*t)+.001*t-.00045))
            strand(pts,rng.uniform(.00013,.00033),rng.uniform(.57,1.51))
    mat=pigment(label+' flyaways',.643)
    mat.use_backface_culling=False
    o=surface(label+'Fiber',verts,faces,colors,uv,{'Head':list(range(len(verts)))},mat)
    o['fiberDye']=list(dye)
    o.hide_set(label!='Pony')
    print(o.name,len(verts),'fibre vertices')
for label in ('Pony','Crop','Twist','Wave'):
    fibres(label)

# Non-color data only. One procedural skin tile, repeated in all four atlas
# quadrants. The texture remains registered under the face profile morphs.
def image_map(mat,name,pixels,y):
    h,w=pixels.shape[:2]
    image=bpy.data.images.new(name,width=w,height=h,alpha=False)
    image.colorspace_settings.name='Non-Color'
    rgba=np.ones((h,w,4),dtype='f');rgba[:,:,:3]=np.clip(pixels,0,1)
    image.pixels.foreach_set(rgba.flatten());image.update();image.pack()
    node=mat.node_tree.nodes.new('ShaderNodeTexImage');node.image=image
    node.location=(-970,y);node.label=name
    return node.outputs['Color']
def roughness(mat,title,values):
    tree=mat.node_tree
    tex=image_map(mat,title,np.stack([np.ones_like(values),values,np.zeros_like(values)],axis=2),-500)
    sep=tree.nodes.new('ShaderNodeSeparateColor');sep.location=(-570,-510)
    tree.links.new(tex,sep.inputs['Color'])
    tree.links.new(sep.outputs['Green'],tree.nodes.get('Principled BSDF').inputs['Roughness'])
def blur(a,count=1):
    for _ in range(count):
        a=(4*a+np.roll(a,1,0)+np.roll(a,-1,0)+np.roll(a,1,1)+np.roll(a,-1,1))*.125
    return a
def skin_finish():
    mat=source.materials[0];tree=mat.node_tree
    n=512
    pits=noise.random((n,n))
    pores=blur(np.where(pits>.963,-(pits-.962)*18,0),2)
    fine=noise.standard_normal((n,n))
    ridges=blur(fine,2)-blur(fine,8)
    elevation=pores+.19*ridges+.035*fine
    def gradient(axis):return (np.roll(elevation,1,axis)-np.roll(elevation,-1,axis))*.82
    vec=np.stack([gradient(1),gradient(0),np.ones((n,n))],axis=-1)
    vec=.5+.5*vec/np.linalg.norm(vec,axis=2)[:,:,None]
    tex=image_map(mat,'Canopy skin relief',np.tile(vec,(2,2,1)),-136)
    normal=tree.nodes.new('ShaderNodeNormalMap');normal.location=(-344,-175)
    normal.inputs['Strength'].default_value=.64
    bs=tree.nodes.get('Principled BSDF')
    tree.links.new(tex,normal.inputs['Color']);tree.links.new(normal.outputs['Normal'],bs.inputs['Normal'])
    # Forehead, nose and lips reflect more narrowly than the cheeks and arms.
    attr=source.uv_layers[0]
    a=np.zeros((n,n));b=np.zeros_like(a)
    for i,loop in enumerate(source.loops):
        x,y,z=source.vertices[loop.vertex_index].co
        if y>-.036 or z<1.502:continue
        u,v=attr.data[i].uv
        j=int(n*((v*2)%1));k=int(n*((u*2)%1))
        value=.174*math.exp(-((x/.024)**2+((z-1.585)/.039)**2))
        value+=.097*math.exp(-((x/.053)**2+((z-1.645)/.023)**2))
        value+=.141*math.exp(-((x/.026)**2+((z-1.534)/.009)**2))
        a[j,k]+=value;b[j,k]+=1
    field=blur(a,84)/(.0007+blur(b,84))
    smoothness=.604-.98*field+.053*blur(fine,2)-.29*pores
    roughness(mat,'Canopy skin response',np.tile(np.clip(smoothness,.37,.81),(2,2)))
skin_finish()
# Cotton, woven stripes and linen retain their scanned tangent-space maps.
# A second, independent layer modulates thread and crease reflectance.
for label,warp,weft,base in [('Linen',83,143,.821),('Stripe',133,149,.788),('Cotton',145,155,.858)]:
    y,x=np.indices((384,384))*pi/192
    weave=np.sin(y*weft+.26*np.sin(x*9))*np.cos(x*warp)
    roughness(obj[label].data.materials[0],label+' fibre response',base+.049*weave+.028*noise.standard_normal(x.shape))
