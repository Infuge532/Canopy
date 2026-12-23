// Contact sheets of every Mission 3 scene and chapter, to look at by eye.
// node build.cjs --out=Checks/Mango.html --qa && node mango-look-qa.cjs [scenes|places|name ...]
const run=require('./mango-qa.cjs'),want=process.argv.slice(2)
const scenes={arrive:[0,'mango-arrive',[1,6,10,13.5,16.5,20,24.5,29]],lantern:[2,'mango-lantern',[1,4,7.5,11.5,14.2,17,19.2,23.5,30]],ledger:[6,'mango-ledger',[1,7,11.5,15,18.5,21.5,26,29.5,32.5]],trucks:[8,'mango-trucks',[1,3,4.7,6.5,9,11.5]],night:[10,'mango-night',[1,4,9,15,20.5,27,30.5,34,38.5,43,46]]}
const go=(i,extra='')=>`if(Campaign.current.cinema)Mango.complete(Campaign.current);Campaign.enter(${i});prefs.immortal=true;${extra}`
const eye=(u,v,h,x,z,y,fov=60)=>`{const q=TrailNavigation.safe(-150+${u},98+${v});place(player,q.x,q.z);lastCell='';for(let i=0;i<28;i++)openForest()};window.eyeFix=()=>{camera.position.copy(Mango.debug.at(${u},${v},${h}));camera.lookAt(Mango.debug.at(${x},${z},${y}));camera.fov=${fov};camera.updateProjectionMatrix();overlay.visible=false};`
const places={
 knoll:[0,eye(-51,14,1.7,-20,-2,1)],gate:[0,eye(-42,-1,1.7,-28,-4,1.2)],granary:[0,eye(-30,-14,1.7,-25,-19,1)],square:[1,eye(-8,6,2.2,4,-4,1)],hall:[4,eye(-6,-10.2,1.7,-6,-16,1)],forge:[6,eye(12.4,-3,1.7,16.5,1.2,1.3)],
 eastroad:[8,eye(28,-7,1.7,42,-2,1)],barricade:[9,eye(-7,-5.5,1.8,10,-6,1.2)],westroad:[7,eye(-24,-4.5,1.8,-50,0,1)]}
run(async({q,p,frames,sheet,start,until,errors})=>{
 await start()
 await q("window.eyeHook??=(()=>{const r=renderer.render.bind(renderer);renderer.render=(s,c)=>{if(c===camera&&window.eyeFix)window.eyeFix();r(s,c)}})();0")
 const all=!want.length||want.includes('scenes')
 for(const [n,[i,id,times]] of Object.entries(scenes))if(all||want.includes(n)){
  await q("window.eyeFix=null;0");await q(go(i)+`Mango.begin(Campaign.current,'${id}');0`);await frames(3)
  await sheet(n,times.map(t=>[id+' '+t,`{const s=Campaign.current;let g=0;while(s.cinema&&s.flightTime<${t}-.1&&g++<900){Campaign.frame(1/24)}}`,3]))
  await q(`{const s=Campaign.current;if(s.cinema&&${i}<10)Mango.complete(s)};0`)
  if(errors.length)break
 }
 if(!want.length||want.includes('places')){const shots=Object.entries(places).filter(([n])=>1).map(([n,[i,e]])=>[n,go(i)+e,40]);await sheet('places',shots)}
 console.log(errors.length?'FAIL':'PASS',errors.slice(0,3))
 if(errors.length)process.exitCode=1
})
