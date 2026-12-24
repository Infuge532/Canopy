const lanternLight=new T.PointLight(0xffb460,0,5,1.7),wick=flat(0xffdda4),lamps=[]
scene.add(lanternLight)
function placard(g,x,y,z,title,sub,w,h,rot=0){
let map=canvasTex(768,224,(p,W,H)=>{
p.fillStyle='#283932';p.fillRect(0,0,W,H)
p.strokeStyle='#d3cda5';p.lineWidth=5;p.strokeRect(13,13,W-26,H-26)
p.fillStyle='#ede3b9';p.textAlign='center';p.font='bold 80px Arial';p.fillText(title.toUpperCase(),W/2,112,W-74)
p.font='bold 35px monospace';p.fillText(sub,W/2,176,W-72)
for(let i=0;i<4600;i++){p.fillStyle=rnd()<.5?'#16170fbf':'#afa88752';p.fillRect(rnd()*W,rnd()*H,rnd()*6,rnd()*3)}})
const plaque=std(0xffffff,{map});plaque.userData.placard={x,y,z,title,sub,w,h}
part(g,plaque,x,y,z,w,h,.044,rot).geometry.setAttribute('uv',new T.BoxGeometry().attributes.uv)}
function cot(g,x,z){
part(g,blackMetal,x,.38,z,.86,.091,2.03,0,true)
for(let s of [-1,1])for(let t of [-1,1])part(g,blackMetal,x+s*.39,.27,z+t*.949,.052,.59,.052)
box(g,canvasCloth,x,.492,z,.865,.15,1.99,.052)
box(g,burlap,x,.63,z-.691,.678,.147,.353,.069).rotation.y=.094
box(g,canvasCloth,x,.60,z+.655,.877,.068,.547,.026)
for(let i=-2;i<=2;i++)part(g,blackMetal,x+i*.171,.67,z-.975,.028,.5,.028)
part(g,blackMetal,x,.941,z-.975,.88,.048,.048)}
function stockade(g){
part(g,cement,0,1.39,-1.64,.17,2.78,2.65,0,true)
for(let s of [-1,1]){
let center=s*2.52
barrier(g,center,1.39,-.32,2.42,2.78,.067)
for(let i=0;i<14;i++)tube(g,blackMetal,new V(center-1.15+i*.177,0,-.32),new V(center-1.15+i*.177,2.78,-.32),.029)
for(let y of [.11,1.08,2.48])part(g,blackMetal,center,y,-.32,2.51,.075,.091)
part(g,blackMetal,s*1.28,1.36,-.32,.124,2.72,.135)
part(g,blackMetal,s*.667,2.49,-.32,1.24,.526,.113,0,true)
placard(g,s*.671,2.461,-.222,s>0?'B  02':'B  01','HOLDING',.86,.317)
cot(g,s*2.79,-1.65)
let latch=group(g,s*1.27,0,-.32)
latch.rotation.y=-s*1.62
for(let j=0;j<7;j++)part(latch,blackMetal,-s*j*.17,1.13,0,.037,2.11,.037)
for(let y of [.09,1.11,2.175])part(latch,blackMetal,-s*.51,y,0,1.09,.065,.069)
part(latch,iron,-s*.88,1.15,0,.23,.277,.096)
barrier(g,s*1.29,1.1,-.86,.1,2.2,1.09)
for(let i=0;i<24;i++){
let xx=s*1.35+(i%6)*.045+(i%2)*.012,yy=1.4+Math.floor(i/6)*.173
part(g,blackMetal,xx,yy,-2.897,.012,.114,.009,0,false,i%6==5?1.18:.074)}}
prop(g,'old_military_crate',2.87,.008,1.91,.28,1.23)
barrier(g,2.87,.18,1.91,.94,.36,.59,.28)
prop(g,'wooden_stool_01',-2.63,0,1.14,.6,1.17)}
function office(g){
cot(g,2.94,-1.44)
part(g,canvasCloth,0,.018,.37,3.93,.008,2.19)
for(let j=0;j<3;j++)part(g,splitWood,-3.16,1.14,-2.77+j*.67,.087,2.26,.073)
for(let j=0;j<5;j++)part(g,splitWood,-3.39,.42+j*.445,-2.089,.626,.073,1.57)
barrier(g,-3.39,1.1,-2.089,.64,2.23,1.57)
for(let j=0;j<3;j++)prop(g,'old_military_crate',-3.382,.46+j*.445,-2.084,PI/2,1.06)
prop(g,'WoodenChair_01',-.89,0,-1.169,PI+.32,.73)
barrier(g,-.89,.535,-1.169,.45,1.05,.46)
prop(g,'wooden_stool_01',2.73,0,.213,.6,1)
let chart=canvasTex(768,512,(p,w,h)=>{
p.fillStyle='#ac9c6e';p.fillRect(0,0,w,h)
for(let i=0;i<950;i++){p.strokeStyle='#49462745';p.beginPath();p.ellipse(rand(0,w),rand(0,h),rand(5,38),rand(5,23),rand(0,PI),0,TAU);p.stroke()}
p.fillStyle='#1a241c80'
for(let i=0;i<22;i++){p.fillRect(i*39,0,1,h);p.fillRect(0,i*39,w,1)}
p.strokeStyle='#375653';p.lineWidth=16;p.beginPath();for(let i=0;i<512;i++)p.lineTo(392+61*sin(i*.026),i);p.stroke()
p.fillStyle='#662714';for(let c of camps){p.fillRect(384+c.x*12,256+c.z*12,26,17)}
p.font='bold 24px monospace';p.fillText('SHEET  14  /  BASIN',31,53)})
mesh(g,new T.PlaneGeometry(2.28,1.43),std(0xffffff,{map:chart}),-.45,1.872,-2.873)
for(let i=0;i<8;i++)part(g,canvasCloth,-2.38,.078+i*.155,2,.831,.152,.52,0,false,.008*i)
barrier(g,-2.38,.62,2,.84,1.24,.531)
prop(g,'old_military_crate',2.6,0,2,.1,1.17)
prop(g,'old_military_crate',2.64,.322,2,-.25,1.08)
barrier(g,2.6,.323,2,1,.65,.62)}
// Crates and plank screens on open ground in the ring, as many on the west side
// as on the east and about as far from the middle.
function ringStores(){
 const keep=seed;seed=90533
 const g=group(scene,0,0,8);g.name='Ring stores'
 for(const [x,z,a] of [[-8,25.5,.2],[8.5,25.5,-.2],[-17,26.2,.1],[17,26.2,-.1],[-6.5,13,.5],[7,0,-.5]]){
  const c=cos(a),s=sin(a),y=min(stairY(x+.7,z),stairY(x-.7,z),stairY(x,z+.5),stairY(x,z-.5))-.03
  for(const [u,v,w,b] of [[-.42,0,.8,0],[.42,0,.8,.06],[0,.55,.8,-.05]])Smash.soft('crate',()=>{part(g,splitWood,x+u*c,y+v+.275,z-8-u*s,w,.55,.82,a+b,true);for(const k of [-1,1])part(g,lumber,x+u*c+k*.424*s,y+v+.275,z-8-u*s+k*.424*c,w-.02,.09,.03,a+b)})}
 const K=DuelMaps.kit({X:0,Y:0,Z:0,block:()=>g,floorY:(x,z)=>stairY(x,z)-.06,M:{...DuelMaps.materials(),planks:splitWood,wood:lumber}})
 for(const [x,z] of [[-7.5,16],[5.5,-6.6]])K.partition([x-.95,z],[x+.95,z],{h:1.9,wood:true,holes:[{s:.95,w:.8,y:.95,h:.6,fill:'boards'}]})
 Smash.survey(g);consolidate(g);seed=keep
}
function quarters(c){
let {x,z,h}=c,g=group(scene,x,h,z),cell=c.kind==='cells',wall=cell?plaster:lumber,frame=cell?cement:splitWood
let P=(m,X,Y,Z,w,H,d,solid=true)=>part(g,m,X,Y,Z,w,H,d,0,solid)
P(cell?cement:splitWood,0,-.174,.54,7.8,.348,7.26,false)
for(let j=0;j<16;j++)P(splitWood,0,-.021,3.072+j*.069,7.88,.055,.063,false)
// The walls come apart under a grenade, during a match in the ring only.
const side=(x0,z0,ang,L,t)=>{const p=hypot(x,z-8)<27?Smash.panel(g,{x:x0,z:z0,ang,L,y1:2.806,t,color:cell?0x8d8474:0x7a6348,skin:cell?'stone':'wood',roof:true,arena:true,lump:.72}):null
 return {put:(...a)=>p?p.take(()=>P(wall,...a)):P(wall,...a),done:()=>p?.done(cell?cement:splitWood)}}
{const back=side(-3.9,-3,0,7.8,.19);back.put(0,1.4,-3,7.8,2.8,.19);back.done()}
for(let s of [-1,1]){
const front=side(s>0?.75:-3.88,3,0,3.13,.194),flank=side(s*3.806,-3.08,-PI/2,6.16,.196)
front.put(s*1.11,1.4,3,.72,2.8,.189)
front.put(s*3.47,1.4,3,.82,2.8,.189)
front.put(s*2.27,.518,3,1.6,1.036,.194)
front.put(s*2.27,2.539,3,1.6,.532,.194);front.done()
P(frame,s*2.26,1.037,3,1.84,.094,.354)
for(let k of [-1,1]){
P(frame,s*2.27+k*.789,1.66,3,.078,1.31,.267)
flank.put(s*3.806,1.4,k*2.081,.193,2.8,1.998)
P(frame,s*3.77,1.4,k*2.988,.284,2.85,.289)}
flank.put(s*3.806,.553,0,.196,1.106,2.204)
flank.put(s*3.806,2.521,0,.196,.566,2.204);flank.done()
P(frame,s*3.804,1.088,0,.349,.096,2.33)
P(frame,s*.767,1.244,3,.144,2.488,.251)
P(frame,s*3.563,1.23,3.912,.192,2.46,.19)
for(let j=-3;j<=3;j++){
if(!cell)continue
P(blackMetal,s*2.27+j*.211,1.67,3,.036,1.207,.036,true)
P(blackMetal,s*3.81,1.666,j*.278,.036,1.21,.036,true)}
if(!cell){
// The front shutters project beyond the wall. Register the angled wood
// individually so the lens and shoulder can pass through the window gap.
for(let f of [-1,1])part(g,splitWood,s*2.27+f*1.13,1.65,3.25,.675,1.26,.069, -f*.31,true)
for(let j=0;j<12;j++)P(frame,s*3.697,.119+j*.229,-2.04,.05,.029,1.71,false)}
for(let j=0;j<4;j++)P(frame,s*3.681,1.4,-2.91+j*1.94,.137,2.83,.164)
P(frame,s*1.95,.233,3.109,3.89,.132,.124,false)
if(!cell)part(g,iron,2.066*s,3.263,0,4.432,.112,6.92,0,false,-s*.244)}
P(frame,0,2.57,3,1.57,.461,.232)
P(frame,0,2.776,0,7.86,.134,6.12)
P(frame,0,2.409,3.897,7.93,.17,.189)
part(g,iron,0,2.607,3.571,8.348,.098,1.697).rotation.x=.21
if(cell)P(cement,0,2.956,0,8.287,.332,6.518)
else{
for(let i=0;i<9;i++)for(let s of [-1,1])P(lumber,0,2.84+i*.115,3*s,7.88-i*.878,.12,.177,false)
P(iron,0,3.808,0,.241,.145,6.99,false)
P(iron,-2.9,3.554,-1.98,.346,1.738,.36,false)
P(blackMetal,-2.9,4.448,-1.98,.505,.13,.5,false)}
for(let side of [-1,1]){
P(blackMetal,side*3.56,2.57,3.91,.269,.207,.266,false)
P(blackMetal,side*3.56,.178,3.91,.244,.228,.246,false)
part(g,frame,side*3.17,2.09,3.91,.109,1.1,.115,0,false,-side*.76)
for(let i=0;i<5;i++)part(g,frame,side*3.37,.03,3.55,rand(.37,.96),.044,.12,rand(-1.45,1.49))}
for(let i=0;i<3;i++){
let off=i-1
P(blackMetal,off*.054,2.39,.12,.009,.411,.009,false)}
tube(g,blackMetal,new V(0,2.127,.12),new V(0,2.24,.12),.212,.063)
ell(g,burlap,0,2.09,.12,.061,.081,.061)
for(let k=-2;k<=2;k++)P(frame,0,2.619,k*1.24,7.56,.205,.154,false)
placard(g,0,2.26,3.986,c.name,'SECTOR   /   '+c.tag,2.008,.459)
placard(g,-3.41,1.657,3.112,c.tag,cell?'DETENTION':'STATION',.58,.4)
if(cell){
stockade(g)
for(let s of [-1,1]){
for(let i=0;i<5;i++)P(blackMetal,s*2.07,1.7+i*.108,-2.883+i*.005,1.174,.039,.027,false)
P(blackMetal,s*2.622,1.909,-2.864,.046,.592,.043,false)
P(blackMetal,s*1.534,1.909,-2.864,.046,.592,.043,false)}
placard(g,3.679,1.527,1.971,'WING '+c.tag,'INTAKE',1.132,.364,-PI/2)
}else office(g)
let X=cell?-2.58:-.451,Z=cell?2.082:-2.33,W=cell?1.71:3.15
P(splitWood,X,.807,Z,W,.115,.89)
for(let s of [-1,1])for(let j of [-1,1])P(frame,X+s*(W/2-.109),.39,Z+j*.31,.107,.78,.111)
prop(g,'wooden_lantern_01',X-W*.34,.87,Z,.18,1.25)
lamps.push(new V(x+X-W*.34,h+1.149,z+Z))
ell(g,wick,X-W*.34,1.067,Z,.038,.097,.038)
for(let i=0;i<4;i++)part(g,i===2?burlap:canvasCloth,X+.07,.883+.034*i,Z,.311,.032,.242,rand(-.37,.37))
for(let i=0;i<14;i++)part(g,burlap,rand(-3.2,3.2),.011,rand(-2.51,2.69),rand(.13,.26),.005,.173,rnd()*PI)
supply(x+X+W*.295,h+.881,z+Z,cell?'armor':'chart')
supply(x+2.65,h+(cell?.342:.633),z+2,'aid')
supply(x+X+W*.037,h+.866,z+Z+.29,'water')
supply(x+X-W*.175,h+.88,z+Z+.194,'can')
supply(x+X+W*.115,h+.88,z+Z-.222,'fruit')
furnish(c,g);Clutter.house(c,g);Smash.survey(g);consolidate(g)}

