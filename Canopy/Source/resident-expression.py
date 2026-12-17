"""Facial sculpting and deformation pass for the Canopy Blender rig.

All distances are metres. +X is the character's anatomical left, -Y is
forward, +Z is up. Expression.npz contains fitted CC0 MakeHuman offsets.
"""
import bpy, math, random
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

data=np.load(out/'source-art'/'Residents'/'Expression.npz')
body=bpy.data.objects['Resident']
def coords(o):
    a=np.empty((len(o.data.vertices),3),dtype='f')
    o.data.vertices.foreach_get('co',a.ravel())
    return a
def morph(o,key,a):
    if not o.data.shape_keys:o.shape_key_add(name='Basis')
    s=o.data.shape_keys.key_blocks.get(key)
    if not s:s=o.shape_key_add(name=key,from_mix=False)
    s.value=0
    s.data.foreach_set('co',np.asarray(a,dtype='f').flatten())
    return s
def surface(name,pts,faces,colors,roughness):
    m=bpy.data.meshes.new(name);m.from_pydata(pts,[],faces);m.update()
    m.polygons.foreach_set('use_smooth',np.ones(len(faces),dtype=bool))
    c=m.color_attributes.new(name='Tint',type='FLOAT_COLOR',domain='POINT')
    c.data.foreach_set('color',np.asarray(colors,dtype='f').flatten())
    uv=m.uv_layers.new(name='Atlas')
    o=bpy.data.objects.new(name,m);scene.collection.objects.link(o);o.parent=rig
    for b in rig.data.bones:o.vertex_groups.new(name=b.name)
    o.vertex_groups['Head'].add(list(range(len(pts))),1,'REPLACE')
    modifier=o.modifiers.new('Canopy rig','ARMATURE');modifier.object=rig
    mat=bpy.data.materials.new(name+' | Canopy');mat.use_nodes=True
    tree=mat.node_tree
    base=tree.nodes.get('Principled BSDF');base.inputs['Roughness'].default_value=roughness
    src=tree.nodes.new('ShaderNodeVertexColor');src.layer_name='Tint';src.location=(-390,260)
    tree.links.new(src.outputs['Color'],base.inputs['Base Color'])
    m.materials.append(mat)
    o['canopyPortrait']=True;o['detailRange']='near' if name=='BrowFibers' else 'mid'
    return o

p=coords(body);x,y,z=p.T
def blend(u):
    t=np.clip(u,0,1)
    return t*t*(3-2*t)
def patch(x0,z0,w,h):
    return np.exp(-(((abs(x)-x0)/w)**2+((z-z0)/h)**2))
# Single-identity corrective shapes. Profiles A-D remain the underlying
# proportions. Keep hairline and eye sockets clear for modular attachments.
styles={
#                   oval square round age  chinW chinH chinD cheek mouth lip noseW noseH ridge side
 'Lina':           (.65, 0, .04,.03, -.21, .14,-.04, .12, .21, .42,-.14, .24,-.06, .18),
 'Teo':            (.13,.83, 0, .38, .44, .21, .28,-.18,-.05, .08, .55, .69, .54,-.18),
 'Mara':           (.08, 0, .72,.13,-.03,-.24, .02, .41,-.24, .13, .37,-.3, .23,-.42),
 'Ivo':            (.03,.95,.21,.06, .39, .01, .03, .12, .64, .68, .77, .29,-.09, .28),
 'Sel':            (.42,.39,.08,.77,-.28, .37, .44,-.36,-.45,-.19,-.18, .77, .67, .47),
 'Ner':            (.04,.09,.56,.16, .53,-.18, .39, .54, .08, .03, .36, .02, .11,-.32),
 'Kira':           (.55, 0, .21,.01,-.38,-.13, .22, .48, .11, .47, .24,-.04, .15, .19),
 'Ari':            (.04,.58,.03,.08, .08, .01,-.16,-.1, .51, .26, .12, .37, .07,-.37),
 'Jo':             (.15,.01,.48,.11, .09, .11,-.15, .32, .34,-.05,-.19, .21, .47, .31),
 'Nico':           (.41,.57, 0,.95, .12, .35, .44,-.38,-.25,-.13, .14, .71, .89,-.51)
}
lock=patch(.033,1.612,.029,.022)
gate=blend((1.68-z)/.06)*blend((.018-y)/.07)*blend((z-1.45)/.055)*(1-blend((lock-.07)/.42))
for label,u in styles.items():
    oval,square,roundness,age,cw,ch,cp,cheek,mouth,lip,nw,nh,ridge,side=u
    d=(oval*data['head-oval']+square*data['head-square']+roundness*data['head-round']+age*data['head-age-incr']+
       cw*data['chin-width-incr']+ch*data['chin-height-incr']+cp*data['chin-prominent-incr']+
       (cheek+.12*side)*data['l-cheek-volume-incr']+(cheek-.12*side)*data['r-cheek-volume-incr']+
       mouth*data['mouth-scale-horiz-incr']+lip*(data['mouth-upperlip-volume-incr']+data['mouth-lowerlip-volume-incr'])+
       nw*data['nose-width1-incr']+nh*data['nose-scale-vert-incr']+ridge*data['nose-curve-convex']+
       side*data['asym-cheek-1-r'])
    d[:,0]+=.0027*side*patch(0,1.57,.022,.031)
    d[:,2]+=.002*side*np.sign(x)*patch(.02,1.539,.013,.013)
    d[:,1]+=.0022*age*patch(.037,1.552,.011,.027)
    # Preserve a continuous lip seal and enough clearance for the teeth.
    d[:,1]*=1-.76*patch(.012,1.54,.029,.02)
    morph(body,'Face'+label,p+d*gate[:,None])

blink=data['eye-left-closure']+data['eye-right-closure']
wide=data['eye-left-opened-up']+data['eye-right-opened-up']
effects={
 'Blink':blink*.969,'EyesWide':wide*.73,
 'Welcome':.80*data['mouth-corner-puller'],
 'Jaw':data['mouth-open']*.39,
 'RoundLips':.53*data['mouth-pursing'],
 'LipTension':.53*data['mouth-depression'],
 'SmileBias':data['mouth-corner-puller']*.31*np.tanh(x[:,None]/.013),
 'BrowLiftL':data['eyebrows-left-up'],
 'BrowLiftR':data['eyebrows-right-up'],
 'BrowInner':data['eyebrows-left-inner-up']+data['eyebrows-right-inner-up'],
 'BrowKnit':data['eyebrows-left-down']+data['eyebrows-right-down']
}
for name,delta in effects.items():morph(body,name,p+delta)
# Align brow ribbons to the exact curved forehead, then groom individual
# tapered hairs in overlapping layers. Identical deformation follows the skin.
rng=random.Random(614)
bvh=BVHTree.FromPolygons(p.tolist(),[list(f.vertices) for f in body.data.polygons])
def contour(xx,zz,pad):
    h=bvh.ray_cast((xx,-.163,zz),(0,1,0),.13)[0]
    return (xx,(h.y if h else -.085)-pad,zz)
brow=bpy.data.objects['CloseDetail']
q=coords(brow)
for i,(xx,yy,zz) in enumerate(q):
    zz+=.0044+.0025*math.exp(-((abs(xx)-.047)/.011)**2)+.0012*xx/.05
    q[i]=contour(xx,zz,.00075)
brow.data.vertices.foreach_set('co',q.ravel())
brow.data.update()
points=[];faces=[];colors=[]
for sign in (-1,1):
    for j in range(162):
        f=(j+rng.random())/162
        xx=.012+.045*f
        zz=1.628+.006*math.sin(f*2.93)-.0028*f+.0012*sign*xx/.05+rng.uniform(-.0024,.0018)
        dx=.0017+.0046*f+rng.uniform(-.00055,.00055)
        dz=.0044-.0068*f+rng.uniform(-.0009,.0009)
        start=len(points)
        shade=rng.uniform(.014,.045)
        for t in (0,.45,1.0):
            width=.00017*(1-.91*t)
            for side in (-1,1):
                points.append(contour(sign*(xx+t*dx-width*side),zz+t*dz+.00064*math.sin(math.pi*t)+width*side,.00118))
                colors.append((shade,shade*.71,shade*.55,1))
        for k in [start,start+2]:faces.append((k,k+1,k+3,k+2))
fibers=surface('BrowFibers',points,faces,colors,.78)
# Inverse-distance transfer limited to the patch of frontal skin under the hair.
candidates=np.flatnonzero((abs(x)<.074)&(z>1.609)&(z<1.661)&(y<-.043))
for target in [brow,fibers]:
    q=coords(target)
    distances=((q[:,None,:]-p[candidates][None,:,:])**2).sum(axis=2)
    local=np.argpartition(distances,4,axis=1)[:,:4]
    k=1/(1.e-7+np.take_along_axis(distances,local,axis=1));k/=k.sum(axis=1,keepdims=True)
    for name in ['BrowLiftL','BrowLiftR','BrowInner','BrowKnit']:
        v=(effects[name][candidates[local]]*k[:,:,None]).sum(1)
        # Continue the skin motion into the less densely sampled outer tail.
        coord=q[:,0]
        if name.startswith('BrowLift'):
            hemi=(coord>0) if name.endswith('L') else (coord<0)
            v[:,2]=.67*v[:,2]+.00238*hemi
        if name=='BrowInner':v[:,2]+=.00088*np.exp(-((abs(coord)-.021)/.018)**2)
        if name=='BrowKnit':v[:,2]-=.00154*np.exp(-((abs(coord)-.024)/.023)**2)
        morph(target,name,q+v)
# Lash curvature follows the leading edge of the upper lid.
lashes=bpy.data.objects['Lashes'];q=coords(lashes)
side=np.abs(q[:,0])-.033
weight=np.sqrt(np.clip(1-(side/.019)**2,0,1))*blend((q[:,2]-1.608)/.005)
for name,scale in [('Blink',-.0102),('EyesWide',.0021)]:
    v=q.copy();v[:,2]+=weight*scale;v[:,1]-=weight*.00088
    morph(lashes,name,v)
# Rotate around the optical centres. The corneal highlight is computed in
# view space by the game and does not rotate with the pigment texture.
eye=bpy.data.objects['Iris'];q=coords(eye)
for name,deg,axis in [('LookEast',15,2),('LookWest',-15,2),('LookHigh',-9,0),('LookLow',11,0)]:
    from mathutils import Matrix
    r=np.array(Matrix.Rotation(math.radians(deg),3,'Z' if axis==2 else 'X'))
    pivot=np.zeros_like(q);pivot[:,0]=np.sign(q[:,0])*.034;pivot[:,1]=-.0685;pivot[:,2]=1.612
    morph(eye,name,pivot+(q-pivot)@r.T)
# Shade the recessed dental arch so lip parting exposes a believable inner
# mouth even under hard outdoor reflections. The lower teeth track jaw angle.
teeth=data['mouth-v'].copy()
teeth[:,1]+=.0028
n=data['mouth-n'];f=data['mouth-idx'];ends=np.cumsum(n)
faces=[f[end-k:end].tolist() for end,k in zip(ends,n)]
colors=[]
for xx,yy,zz in teeth:
    a=.16+.18*math.exp(-(xx/.017)**2)*blend((-yy-.068)/.023)
    colors.append((a,a*.863,a*.695,1))
mouth=surface('Mouth',teeth.tolist(),faces,colors,.56)
opened=teeth.copy()
under=blend((1.5404-teeth[:,2])/.003)
opened[:,2]-=.0125*under;opened[:,1]+=.0068*under
morph(mouth,'Jaw',opened)
