// Use the painted coat as a colour field for short, tapered guard hairs.
// Interpolate the original weights so the fur travels with each joint.
function brush(g,mat){
let a=g.attributes,idx=g.index?.array,saved=seed
seed=10807
let pos=[],norm=[],uv=[],ids=[],weights=[],colors=[]
let sample=(attr,i)=>new V().fromBufferAttribute(attr,i)
for(let j=0;j<(idx?.length||a.position.count);j+=3){
let i=idx?idx[j]:j,k=idx?idx[j+1]:j+1,l=idx?idx[j+2]:j+2
let p=sample(a.position,i),r=sample(a.position,k).sub(p),s=sample(a.position,l).sub(p)
if(p.y<-.27&&p.z>-.5||p.y>.3&&p.z>.49)continue
let area=r.clone().cross(s).length(),count=min(12,Math.floor(area*6820+rnd()))
for(let h=0;h<count;h++){
let x=rnd(),y=rnd()
if(x+y>1){x=1-x;y=1-y}
let o=p.clone().addScaledVector(r,x).addScaledVector(s,y)
let avg=(attr,c)=>attr.getComponent(i,c)*(1-x-y)+attr.getComponent(k,c)*x+attr.getComponent(l,c)*y
let n=new V(...[0,1,2].map(c=>avg(a.normal,c))).normalize()
let tangent=new V(rand(-1,1),rand(-1,1),rand(-1,1)).cross(n).normalize()
let length=rand(.012,.039)*(o.z<-.44?1.56:1)
let end=o.clone().addScaledVector(n,length).addScaledVector(tangent,length*.29)
end.z-=length*.67;end.y-=length*.32
let base=rand(.72,1.08)
for(let t of [-1,1,0]){
let pt=t?o.clone().addScaledVector(tangent,t*.0044).addScaledVector(n,-.005):end
pos.push(...pt.toArray());norm.push(...n.toArray());uv.push(avg(a.uv,0),avg(a.uv,1))
let c=base*(t?.91:1.19);colors.push(c,c,c)
let blend=new Map()
for(let [id,factor] of [[i,1-x-y],[k,x],[l,y]])for(let b=0;b<4;b++){
let bone=a.skinIndex.getComponent(id,b),weight=a.skinWeight.getComponent(id,b)*factor
if(weight)blend.set(bone,(blend.get(bone)||0)+weight)}
let best=[...blend].sort((a,b)=>b[1]-a[1]).slice(0,4),sum=best.reduce((f,u)=>f+u[1],0)
for(let b=0;b<4;b++){ids.push(best[b]?.[0]||0);weights.push((best[b]?.[1]||0)/sum)}
}}}
let fur=new T.BufferGeometry()
for(let [name,values,width] of [['position',pos,3],['normal',norm,3],['color',colors,3],['uv',uv,2],['skinWeight',weights,4]])fur.setAttribute(name,new T.Float32BufferAttribute(values,width))
fur.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4));seed=saved
let coat=new T.MeshLambertMaterial({map:mat.map,vertexColors:true,side:T.DoubleSide})
coat.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal*=faceDirection;')}
return [fur,coat]}

