"""Canopy human portraits, fully rigged garments and material maps, Blender 5.2.
Invoked from villager-workbench.py, with a real Blender object for each wardrobe layer.
"""
from pathlib import Path
import bpy
import numpy as np
folder=out/'source-art'/'Residents'
data=np.load(folder/'anatomy.npz')
joints=['Pelvis','Chest','Neck','Head','ArmL','ElbowL','HandL','ThighL','ShinL','FootL','ArmR','ElbowR','HandR','ThighR','ShinR','FootR']
def material_for(label):
    material=bpy.data.materials.new(label+' | Canopy')
    material.use_nodes=True
    tree=material.node_tree
    bs=tree.nodes.get('Principled BSDF')
    def texture(path,y=280):
        n=tree.nodes.new('ShaderNodeTexImage')
        n.location=(-720,y)
        n.image=bpy.data.images.load(str(path))
        n.image.pack()
        return n
    name=folder/(label+'.jpg')
    cut=not name.is_file()
    if cut:name=name.with_suffix('.png')
    n=texture(name)
    tree.links.new(n.outputs['Color'],bs.inputs['Base Color'])
    bs.inputs['Roughness'].default_value=.27 if label=='Iris' else .58 if label=='Resident' else .69 if cut else .82
    normal=folder/(label+'-normal.jpg')
    if normal.is_file():
        g=texture(normal,-100)
        g.image.colorspace_settings.name='Non-Color'
        nn=tree.nodes.new('ShaderNodeNormalMap');nn.location=(-370,-160)
        nn.inputs['Strength'].default_value=.69
        tree.links.new(g.outputs['Color'],nn.inputs['Color'])
        tree.links.new(nn.outputs['Normal'],bs.inputs['Normal'])
    if cut:
        material.use_backface_culling=False
        tree.links.new(n.outputs['Alpha'],bs.inputs['Alpha'])
        material.blend_method='CLIP';material.alpha_threshold=.32
    return material
def bake_occlusion(geom):
    # Hemispherical visibility sampled in bind space. Crease shadows around
    # nostrils, lips, ears and fingers stay on the skin as the pose changes.
    from mathutils.bvhtree import BVHTree
    from mathutils import Vector
    from math import cos,sin,sqrt
    tree=BVHTree.FromPolygons([v.co for v in geom.vertices],[p.vertices[:] for p in geom.polygons])
    color=geom.color_attributes.new(name='Ambient',type='FLOAT_COLOR',domain='POINT')
    samples=[]
    for i in range(15):
        phi=2.39996*i
        r=sqrt((i+.5)/15)
        samples.append((r*cos(phi),r*sin(phi),sqrt(1-r*r)))
    for v in geom.vertices:
        axis=v.normal
        tangent=axis.orthogonal().normalized()
        bitangent=axis.cross(tangent)
        origin=v.co+axis*.00019
        vis=0
        for u,s,h in samples:
            distance=tree.ray_cast(origin,tangent*u+bitangent*s+axis*h,.033)[3]
            if distance is not None:vis+=1-distance/.033
        shade=1-.72*vis/len(samples)
        color.data[v.index].color=(shade,shade,shade,1)
def facekeys(o,p):
    o.shape_key_add(name='Basis')
    def shape(name,v):
        s=o.shape_key_add(name=name,from_mix=False)
        s.value=0
        s.data.foreach_set('co',v.astype('f').flatten())
    x,y,z=p.T
    # Vary jaw, chin, cheeks and nose but lock tiny accessories to the eye sockets.
    ring=np.exp(-(((abs(x)-.033)/.028)**4+((z-1.612)/.021)**4))
    for key in 'ABCD':
        shape('Profile'+key,p+data['Resident_'+key]*(1-.965*ring[:,None]))
    lids=p.copy()
    for i,(xx,yy,zz) in enumerate(p):
        off=abs(xx)-.033
        t=(zz-1.612)
        if abs(off)>.02 or yy>-.074 or abs(t)>.015: continue
        strength=min(1,max(0,(.02-abs(off))/.006))*min(1,(.015-abs(t))/.009)
        if t>0:lids[i,2]-=min(t+.0028,.0082)*strength
        else:lids[i,2]+=min(-t,.0027)*strength
        lids[i,1]-=.0017*strength
    shape('Blink',lids)
    smile=p.copy()
    t=np.exp(-(((abs(x)-.023)/.015)**2+((z-1.535)/.018)**2))*np.clip((-y-.035)/.035,0,1)
    smile[:,2]+=.005*t;smile[:,0]+=.0021*np.sign(x)*t
    smile[:,1]+=.0025*t
    shape('Welcome',smile)
    # Retain the palm volume and taper the curl from knuckle to fingertip.
    # Lesser fingers lead by a few millimetres, with an opposing thumb.
    for side,sign in (('L',-1),('R',1)):
        fingers=p.copy()
        u=np.clip((.779-z)/.089,0,1)*(sign*x>.214)
        arc=u*u*(.94+.18*np.sin(31*y))
        fingers[:,0]-=.059*sign*arc
        fingers[:,2]+=.036*arc*u
        fingers[:,1]+=.013*u*(1-np.clip((y+.124)/.096,0,1)*1.68)
        thumb=np.clip((.818-z)/.058,0,1)*np.clip((.228-abs(x))/.021,0,1)*(sign*x>.155)
        fingers[:,0]+=.021*sign*thumb
        fingers[:,1]+=.011*thumb
        shape('Palm'+side,fingers)
def piece(label):
    points=data[label+'_v'].copy()
    weights=data[label+'_w']
    if label=='Iris':
        points[:,1]-=.0014
        points[:,0]+=np.sign(points[:,0])*.0011
    if label=='Wave':
        x,y,z=points.T
        z+=.023*np.clip((-y-.03)/.045,0,1)*np.clip((1.705-z)/.06,0,1)
    if label=='Shoes':
        points[:,2]-=.021*np.clip((.201-points[:,2])/.127,0,1)
    if label in ('Linen','Stripe','Cotton'):
        # Narrow the trouser cuff slightly and add an asymmetric fabric break.
        x,y,z=points.T
        ripple=np.exp(-(((z-.158)/.075)**2))*.0036*np.sin(84*x+53*y)
        z+=ripple
    tri=data[label+'_f']
    loops=data[label+'_n']
    ends=np.cumsum(loops)
    faces=[tri[end-n:end].tolist() for end,n in zip(ends,loops)]
    geom=bpy.data.meshes.new(label);geom.from_pydata(points.tolist(),[],faces);geom.update()
    geom.polygons.foreach_set('use_smooth',np.ones(len(faces),dtype=bool))
    o=bpy.data.objects.new(label,geom);scene.collection.objects.link(o);o.parent=rig
    o['canopyPortrait']=True
    t=geom.uv_layers.new(name='Atlas')
    uv=data[label+'_uv']
    if label=='Resident':uv=uv*.5+np.array([0,.5])
    t.data.foreach_set('uv',uv.astype('f').flatten())
    # All layers use identical joint order. Limit each point to four influences.
    groups=[o.vertex_groups.new(name=name) for name in joints]
    for i,row in enumerate(weights):
        idx=np.argsort(row)[-4:]
        subtotal=row[idx].sum()
        for j in idx:
            if row[j]>.00005:groups[j].add([i],float(row[j]/subtotal),'REPLACE')
    mod=o.modifiers.new('Canopy rig','ARMATURE');mod.object=rig
    geom.materials.append(material_for(label))
    if label=='Resident':
        bake_occlusion(geom)
    reductions={'Resident':.19,'Linen':.15,'Cotton':.28,'Stripe':.39,'Shoes':.26}
    if label in reductions:
        low=o.copy();low.data=geom.copy();low.name=label+'Far'
        low.data.name=low.name;scene.collection.objects.link(low)
        bpy.context.view_layer.objects.active=low
        dec=low.modifiers.new('Portrait reduction','DECIMATE');dec.ratio=reductions[label]
        low.modifiers.move(1,0);bpy.ops.object.modifier_apply(modifier=dec.name)
        low.hide_set(True)
        if label=='Resident':facekeys(o,points)
    if label in ('Twist','Wave','Crop','Stripe','Cotton'):o.hide_set(True)
    print(label,len(points),'points')
for label in ['Resident','Iris','CloseDetail','Lashes','Crop','Twist','Wave','Pony','Linen','Stripe','Cotton','Shoes']:
    piece(label)
