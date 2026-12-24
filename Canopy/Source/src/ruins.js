const templeX=-8.6
const onTrail=(x,z,extra=0)=>abs(x-templeX)<(z<4.7?3.35:2.09)+extra&&z> -3.2-extra&&z<17.6+extra
function trailY(z){return 1.19+2.59*clamp((11.4-z)/8)}
function stairY(x,z,feet){
let deck=deckHeight(x,z,feet);if(deck!==undefined)return deck
if(abs(x-templeX)<1.9&&z<11.4&&z>3.4)return 1.19+.162*clamp((11.4-z)/.5,0,16)
if(abs(x-templeX)<1.9&&z>=-1.35&&z<=3.4)return 3.81
return skinY(x,z)}
function ruins(){
seed=364263
const blockMat=std(0x999c99,{map:maps.rock_pitted_mossy,normalMap:maps.rock_pitted_mossy_norm,roughness:.82})
const faceMat=std(0xadada4,{map:maps.large_sandstone_blocks,normalMap:maps.large_sandstone_blocks_norm})
const mossMat=std(0xb2baa2,{map:maps.mossy_sandstone,normalMap:maps.mossy_sandstone_norm})
for(let mat of [blockMat,faceMat,mossMat])stainable(mat)
let slabs=[[],[],[]]
// Every block of the temple can be blasted out of it; nothing smaller does it.
const temple=Smash.temple(0x8d8f84)
function slab(x,y,z,w,h,d,mat=0,rot=0){
if(h>.64&&y<7.6)temple.walls.push(barrier(scene,x,y,z,w,h,d,rot,'stone'))
let g=new B.RoundedBoxGeometry(w,h,d,2,min(.079,min(w,h,d)*.17))
let p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv
let f=rand(0,3),q=rand(0,3)
for(let i=0;i<p.count;i++){
let X=p.getX(i),Y=p.getY(i),Z=p.getZ(i),u=abs(n.getX(i))>.57?Z:X,v=abs(n.getY(i))>.57?Z:Y
let t=mat===1?.234:.56
uv.setXY(i,u*t+f,v*t+q)
let j=.013*sin(X*11+Y*13+Z*5+q)*cos(Z*14+X*3)
p.setXYZ(i,X+j,Y+j*.83,Z+j)}
g.rotateY(rot);g.translate(x,y,z);slabs[mat].push(g)}
const X=templeX
for(let i=0;i<16;i++){
let h=1.19+.162*(i+1),z=11.15-i*.5,p=-1.96
let cuts=[rand(-1.25,-.56),rand(.13,1.1),1.96]
for(let b of cuts){slab(X+(p+b)/2,h-.17,z,b-p-.013,.34,.56,i%5===0?2:0,rand(-.017,.017));p=b}
for(let j of [-1,1])slab(X+j*2.06,h-.13+rand(-.08,.09),z,.43,.62,.53,2,rand(-.08,.08))}
for(let i=0;i<4;i++)slab(X,3.68,2.78-i*1.18,3.82,.26,1.21,2)
seed=1768281127
const curtain=botanicalBatch('ivy')
const tuft=detailBatches('fern_02',[2,3])[0]
const stemParts=[],rootParts=[]
const tangled=maps.bark_brown_02.clone();tangled.repeat.set(2.85,1.2)
const rootMat=std(0xb8ae91,{map:tangled,normalMap:maps.bark_brown_02_norm})
function root(points,r,end=.19,count=15){
let g=new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new V(...p))),count,r,r<.07?5:10,false)
let p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv
for(let i=0;i<p.count;i++){
let f=u.getX(i),s=r*f*(1-end)
p.setXYZ(i,p.getX(i)-n.getX(i)*s,p.getY(i)-n.getY(i)*s,p.getZ(i)-n.getZ(i)*s)
}
rootParts.push(g)}
function drape(x,y,z,len,scale=1){
let old=new V(x,y,z),a=rand(0,TAU)
let N=Math.ceil(len/.3)
for(let i=0;i<N;i++){let t=(i+1)/N
let p=new V(x+sin(5*t+a)*.07,y-t*len,z+.07*sin(a+t*7))
line(stemParts,old,p,.013*scale,.009*scale,4)
if(i<2||rnd()<.62)put(curtain,p.x,p.y,p.z,rand(.19,.39)*scale,rand(.37,.65)*scale,.6,rand(-1.35,1.35),PI+rand(-.36,.36),rand(-.22,.22),choose([0x769d44,0xa8ad61,0x8aaf6f]))
old=p}}
for(let sign of [-1,1]){
let center=X+sign*2.18
for(let z of [2.65,-.47]){
slab(center,4.03,z,1.46,.68,1.55,2)
for(let i=0;i<5;i++)slab(center,4.7+i*.65,z,1.04-i*.028,.667,1.08,0,rand(-.035,.035))
for(let i=0;i<3;i++)slab(center,7.72+i*.17,z,1.2+i*.23,.195,1.3+i*.19,i%2?0:2)
solids.push({x:center,z,r:.62,bottom:-1,top:8.2})
}
let w=sign<0?4.8:1.64
{let saved=seed;slab(center+sign*(w*.5+.44),1.07,2.45,w,3.91,1.1,1);seed=saved}
slab(center+sign*(w*.5+.44),5.21,2.45,w,4.54,1.13,1)
for(let j=.5;j<w+.5;j+=.66)solids.push({x:center+sign*j,z:2.45,r:.62,top:7.42,bottom:-1})
for(let i=0;i<3;i++)slab(center+sign*(w*.5+.44),7.37+i*.22,2.45,w+.3,.27,1.27+i*.16,2)
for(let j=0;j<16;j++)drape(center+sign*rand(.18,w+.37),7.95,3.32,rand(.63,4.04))
for(let j=0;j<13;j++){
let x=center+rand(-.56,.56),z=3.31
root([[center+sign*.86,9.64,2.44],[center+sign*.41,8.69,3.31],[x,7.65,z+.25],[x+rand(-.36,.36),6.3,z+.08],[x,4.17,z],[x+rand(-.3,.3),3.89,z+rand(.34,1.5)]],rand(.036,.21))}
}
slab(X,8.29,2.64,6.55,.59,1.64,1)
slab(X,8.67,2.64,6.89,.24,1.84,2)
slab(X,8.84,2.64,6.97,.19,1.98,0)
slab(X,8.17,.86,6.1,.56,2.92,2)
for(let j=0;j<39;j++){
let x=X+rand(-3.46,3.46)
drape(x,8.96,3.66,rand(.48,abs(x-X)<1.4?1.31:3.52))
put(tuft,x,8.95,rand(2.9,3.66),rand(.76,2.86))}
for(let i=0;i<160;i++){
let z=rand(2.8,17),x=X+choose([-1,1])*rand(1.97,4.45)
let s=rand(.8,3.08)
put(tuft,x,skinY(x,z)-.094,z,s,s,s,rnd()*TAU)}
seed=26795475
let litter=botanicalBatch('litter',false)
for(let i=0;i<1450;i++){
let z=rand(3.48,17.2),x=X+rand(-3.25,3.25),s=rand(.42,1.38)
let y=abs(x-X)<1.89&&z<11.4?1.19+.162*Math.ceil((11.4-z)/.5):ground(x,z)
put(litter,x,y+.019,z,s*.15,s*.15,s*.15,rnd()*TAU,rand(-.23,.23),rand(-.17,.17),choose([0xbf783e,0xffb95a,0x927243,0xc6a065]))}
let m=0
for(let data of [slabs[0],slabs[1],slabs[2],rootParts,stemParts]){
let obj=mesh(scene,merge(data),[blockMat,faceMat,mossMat,rootMat,lam(0x615232)][m++]);obj.receiveShadow=obj.castShadow=true;obj.userData.kind=m<=3?'stone':'wood';structures.push(obj)
if(m<=3&&!obj.geometry.index){let start=0;const list=[];for(const g of data){const block=new T.Mesh(g);block.userData.piece=temple;Smash.note(list,block,start,g,obj.matrixWorld);start+=g.attributes.position.count}Smash.merged(obj,list)}}
seed=1260339817
let jade=batch(scanGeo.rock_moss_set_01[2],std(0x829552,{map:maps.mossy_rock,normalMap:maps.mossy_rock_norm}))
roughStone(jade.mat)
for(let i=0;i<92;i++){
let z=rand(-14,24),x=river(z)+choose([-1,1])*rand(width(z)*.57,width(z)+.67),s=rand(.21,.84)
if(z>3&&z<10&&x<.35)continue
put(jade,x,ground(x,z)-.12,z,s,s*.8,s,rand(0,TAU))
if(s>.52)solids.push({x,z,r:s*.71,bottom:-2,top:ground(x,z)+s*.69})}
for(let i=0;i<38;i++){
let x=rand(-4.87,4.9),z=rand(-14.68,-11.3),s=rand(.41,1.76)
if(abs(x)<1.17&&z> -13)continue
put(jade,x,-.17,z,s,s*.92,s,rand(0,TAU))}

}
