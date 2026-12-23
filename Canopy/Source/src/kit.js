// Close-up model. Dimensions are in the view camera's local space.
const graphite=std(0x383a39,{roughness:.44,metalness:.48}),edge=std(0x636462,{roughness:.37,metalness:.54}),black=std(0x141719,{roughness:.56,metalness:.28}),ceramic=std(0x68665a,{roughness:.6,metalness:.27})
const wear=canvasTex(768,768,g=>{
g.fillStyle='#c1c1bf';g.fillRect(0,0,768,768)
for(let i=0;i<160000;i++){let v=rand(50,255)|0
g.fillStyle='rgba('+v+','+v+','+v+',.37)';g.fillRect(rnd()*768,rnd()*768,rand(.2,3.3),rand(.2,3))}
for(let i=0;i<690;i++){
let x=rnd()*768,y=rnd()*768
g.strokeStyle=rnd()<.5?'#f9f6e381':'#322d2051';g.lineWidth=rand(.4,1.9)
g.beginPath();g.moveTo(x,y);g.lineTo(x+rand(-45,45),y+rand(-5,5));g.stroke()}
for(let i=0;i<800;i++){let x=rnd()*768,y=rnd()*768
g.fillStyle='#fff9e697';g.fillRect(x,rnd()<.5?rand(0,17):rand(753,768),rand(.2,11),rand(.5,3))}})
wear.wrapS=wear.wrapT=T.RepeatWrapping
for(let m of [graphite,edge,black,ceramic]){
m.map=wear;m.bumpMap=wear;m.bumpScale=.000095;m.envMapIntensity=2.35}
function panel(g,x,y,z,w,h,map,rot=0){
let m=mesh(g,new T.PlaneGeometry(w,h),std(0xffffff,{map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}),x,y,z)
m.rotation.y=rot;return m}
function marking(text,sub){
return canvasTex(512,160,g=>{
g.fillStyle='#c8c7b6';g.font='700 65px Consolas';g.fillText(text,10,70);g.font='42px Consolas';g.fillText(sub,10,128)
for(let i=0;i<6000;i++)g.clearRect(rnd()*512,rnd()*160,3,2)
})}
function collar(g,m,x,y,z,r,depth,hole,segments=48){
let p=[[hole,-depth/2],[r-.001,-depth/2],[r,-depth/2+.001],[r,depth/2-.001],[r-.001,depth/2],[hole,depth/2],[hole,-depth/2]].map(([r,h])=>new T.Vector2(r,h))
let c=mesh(g,new T.LatheGeometry(p,segments),m,x,y,z);c.rotation.x=PI/2;return c}
function screw(g,x,y,z,r=.004,angle=0){
let head=group(g,x,y,z);head.rotation.y=angle
collar(head,black,0,0,0,r*1.29,.002,.0001,18)
collar(head,edge,0,0,.001,r,.0024,.0001,18)
collar(head,rubber,0,0,.0021,r*.57,.0007,.0001,6)
}
function cable(g,m,points,r=.002){
mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new V(...p))),28,r,7,false),m)}
// The AR-07's reticle: one red dot and the soft light round it, no ring.
function kitReticle(optic){
const ret=canvasTex(256,256,g=>{const glow=g.createRadialGradient(128,128,10,128,128,52);glow.addColorStop(0,'#ff240066');glow.addColorStop(.4,'#ff24001c');glow.addColorStop(1,'#ff240000')
g.fillStyle=glow;g.fillRect(0,0,256,256);g.fillStyle='#ff2400';g.beginPath();g.arc(128,128,15,0,TAU);g.fill()})
let point=mesh(optic,new T.PlaneGeometry(.019,.019),flat(0xffffff,{transparent:true,map:ret,depthWrite:false}),0,0,.028)
point.material.color.setRGB(3.15,1.03,1);point.renderOrder=4}
function kitRifle(g){
// 2.24: a modern rifle from GunWorks, same hands, muzzle and sight line.
if(typeof GunWorks!=='undefined'){g.userData.modern=true;g.userData.sightY=GunWorks.SIGHT_Y;GunWorks.ar07(g);const optic=group(g,0,GunWorks.SIGHT_Y,.012);optic.userData.optic=true;GunWorks.holoRig(optic);kitReticle(optic);return}
const upper=group(g)
box(g,graphite,0,-.052,-.069,.067,.078,.113,.009).rotation.x=.095
box(g,black,0,-.139,-.091,.052,.154,.084,.008).rotation.x=.194
for(let j=0;j<4;j++)box(g,graphite,-.026,-.137,-.118+j*.017,.004,.133,.007,.002).rotation.x=.194
box(g,graphite,0,-.209,-.105,.058,.016,.088,.004).rotation.x=.194
box(g,black,0,-.107,.074,.039,.152,.048,.009).rotation.x=-.27
box(g,graphite,0,-.088,.015,.026,.011,.065,.005)
for(let j of [-1,1]){box(g,graphite,.034*j,-.06,-.069,.004,.012,.097,.002);screw(g,.035*j,-.044,-.042,.004,j*PI/2)}
for(let [z,r,l,m] of [[.09,.039,.193,graphite],[-.091,.036,.209,black],[-.29,.032,.24,graphite],[-.441,.016,.114,steel],[-.544,.024,.13,black]]){
tube(upper,m,new V(0,.008,z-l/2),new V(0,.008,z+l/2),r)}
for(let i=0;i<5;i++)collar(g,graphite,0,.008,-.494-i*.022,.025,.012,.022,24)
box(g,black,0,-.036,.126,.057,.064,.238,.008)
box(g,graphite,0,-.008,.002,.068,.078,.342,.013)
box(g,black,0,.017,.205,.071,.067,.105,.015)
box(g,ceramic,0,.023,.259,.069,.056,.034,.008)
box(g,graphite,0,.014,.283,.064,.041,.03,.007)
box(g,edge,0,.041,.072,.042,.013,.233,.004)
for(let j of [-1,1]){
box(g,graphite,.032*j,.007,.095,.019,.043,.159,.007)
box(g,black,.037*j,.006,.11,.011,.025,.096,.004)
box(g,ceramic,.032*j,.023,-.269,.007,.024,.276,.003)
box(g,graphite,.029*j,-.01,-.273,.012,.036,.278,.004)
for(let i=0;i<9;i++){
box(g,black,.0358*j,.019,-.153-i*.029,.0027,.011,.021,.001)
box(g,black,.036*j,-.008,-.153-i*.029,.0015,.011,.018,.0005).rotation.x=.32}
for(let z of [-.396,-.145,.048,.159])screw(g,.038*j,.006,z,.004,j*PI/2)
}
box(g,black,0,.044,-.139,.042,.01,.548,.002)
for(let i=0;i<34;i++){
let z=.152-i*.0166
box(g,graphite,0,.051,z,.044,.008,.01,.0015)
if(i%3===0)box(g,edge,-.011,.055,z,.003,.0006,.004)}
box(g,black,0,.06,-.352,.054,.018,.071,.003)
box(g,graphite,0,.073,-.372,.019,.025,.019,.004)
for(let i of [-1,1])box(g,graphite,i*.013,.086,-.373,.005,.03,.014,.002).rotation.z=i*-.23
box(g,edge,0,.085,-.372,.004,.018,.005)
box(g,black,0,.06,.017,.074,.018,.132,.004)
box(g,graphite,0,.071,.024,.068,.017,.105,.005)
box(g,black,0,.079,.022,.051,.019,.08,.006)
for(let j of [-1,1]){
box(g,edge,j*.036,.063,.032,.009,.011,.078,.003)
box(g,graphite,.031*j,.086,.021,.012,.04,.059,.005).rotation.z=-.36*j
screw(g,.028*j,.069,.079,.0055)
screw(g,.04*j,.062,.044,.0065,PI/2*j)}
const optic=group(g,0,.124,.012)
hood(optic)
kitReticle(optic)

cable(g,black,[[-.035,.002,.123],[-.054,.009,.08],[-.046,.03,-.01],[-.041,.022,-.168],[-.035,.003,-.215]],.0035)
panel(g,-.043,.006,.109,.079,.022,marking('CNP / 07','FIELD DIVISION'),-PI/2)
box(g,graphite,-.034,.061,.024,.012,.023,.09,.005)
panel(g,-.041,.063,.023,.082,.02,marking('CANOPY','FOREST  /  07'),-PI/2)
for(let j of [-1,1]){
box(g,graphite,.021*j,.059,.101,.013,.018,.064,.005)
screw(g,.027*j,.06,.101,.006,PI/2*j)}
panel(g,0,.064,.084,.045,.013,marking('V E R D E','NO. 021381'),0)
for(let i=0;i<6;i++){
box(g,black,0,.056,.097+i*.014,.046,.008,.009,.001)
}
box(g,black,0,.059,.201,.068,.026,.065,.007)
box(g,edge,0,.069,.201,.045,.014,.047,.004)
box(g,graphite,0,.076,.204,.035,.009,.039,.003)
box(g,edge,0,.075,.188,.038,.003,.004,.001)
for(let i=0;i<6;i++)box(g,black,0,.081,.193+i*.004,.033,.001,.002)
screw(g,0,.06,.233,.008)
for(let j of [-1,1])screw(g,.024*j,.058,.233,.004)
}
function chrono(parent){
let w=group(parent,-.164,-.045,-.138);w.rotation.set(.82,-.38,.21)
tube(w,black,new V(0,-.014,0),new V(0,.012,0),.042)
let top=group(w,0,.014,0);top.rotation.x=-PI/2
collar(top,graphite,0,0,0,.044,.012,.036)
collar(top,edge,0,0,.006,.038,.003,.035)
for(let i=0;i<40;i++){
let a=TAU*i/40;box(top,black,.044*sin(a),.044*cos(a),0,.004,.004,.009,.001).rotation.z=-a}
let dial=canvasTex(512,512,g=>{
g.fillStyle='#152121';g.fillRect(0,0,512,512)
g.translate(256,256)
for(let i=0;i<60;i++){g.fillStyle=i%5?'#a0a496':'#f9ecbf';g.fillRect(-3,-240,i%5?5:10,i%5?17:32);g.rotate(TAU/60)}
g.textAlign='center';g.fillStyle='#ceddcb';g.font='bold 98px Consolas';g.fillText('10:42',0,25)
g.fillStyle='#efa474';g.font='bold 33px Consolas';g.fillText('CANOPY',0,-99)
g.font='bold 32px Consolas';g.fillStyle='#c0d9c1';g.fillText('DAY   01',0,96)})
mesh(top,new T.CircleGeometry(.035,44),flat(0xffffff,{map:dial}),0,0,.005)
tube(w,graphite,new V(.041,0,0),new V(.049,0,0),.006)
}
function hood(optic){
let shape=new T.Shape()
function arch(p,w,b,t,r){
p.moveTo(-w,b+r);p.lineTo(-w,t-r);p.quadraticCurveTo(-w,t,-w+r,t);p.quadraticCurveTo(0,t+.006,w-r,t)
p.quadraticCurveTo(w,t,w,t-r);p.lineTo(w,b+r);p.quadraticCurveTo(w,b,w-r,b);p.lineTo(-w+r,b);p.quadraticCurveTo(-w,b,-w,b+r)}
arch(shape,.053,-.053,.042,.016)
let path=new T.Path();arch(path,.043,-.029,.034,.012);shape.holes.push(path)
let shell=new T.ExtrudeGeometry(shape,{depth:.054,bevelThickness:.0014,bevelSize:.001,bevelSegments:4,curveSegments:14})
let uv=shell.attributes.uv
for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*7+.46,uv.getY(i)*7+.48)
mesh(optic,shell,graphite,0,0,-.011)
mesh(optic,shell,black,0,.001,-.026).scale.set(.98,.967,.35)
box(optic,black,0,-.047,.023,.098,.033,.095,.009)
box(optic,graphite,0,-.048,.069,.091,.026,.014,.006)
for(let side of [-1,1]){
screw(optic,.036*side,-.046,.076,.0051)
screw(optic,.052*side,-.032,.017,.0061,side*PI/2)
box(optic,rubber,.011*side,-.046,.077,.017,.016,.006,.003)
box(optic,edge,.011*side,-.046,.0801,.006,.001,.001)
if(side==1)box(optic,edge,.011,-.046,.0801,.001,.006,.001)}
panel(optic,0,-.033,.049,.047,.009,marking('CANOPY','VX  1247'))
box(optic,ceramic,0,-.048,-.065,.078,.033,.078,.012)
box(optic,black,-.039,-.045,-.065,.006,.023,.055,.003)
let glass=mesh(optic,new T.PlaneGeometry(.086,.066),std(0x356575,{metalness:.7,roughness:.22,transparent:true,opacity:.16,depthWrite:false,envMapIntensity:1.4}),0,.003,.026)}

