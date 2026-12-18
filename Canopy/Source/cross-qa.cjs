// Checks that towns, grenade limbs and knife kills work together.
// node build.cjs --out=Checks/After.html --qa && node cross-qa.cjs
const {chromium}=require('playwright'),fs=require('fs')
;(async()=>{
const browser=await chromium.launch({channel:'chrome',headless:true}),errors=[]
try{
 const p=await browser.newPage({viewport:{width:1280,height:720}})
 p.on('pageerror',e=>errors.push(e.stack.slice(0,500)))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
 await p.goto(require('url').pathToFileURL(process.cwd()+'/Checks/After.html').href+'?classic',{timeout:95000})
 await p.waitForFunction(()=>window.inspectWorld&&document.querySelector('#load').hidden,null,{timeout:95000})
 const q=s=>p.evaluate(x=>window.inspectWorld(x),s)
 await q("patrols=false;$('lobby').hidden=true;requestPlay(true);prefs.immortal=true;prefs.effects=2;setEffectsMode();refreshWorld=true;0")
 await p.waitForFunction(()=>window.inspectWorld("state==='play'&&elapsed>.8"),null,{timeout:30000})
 const out=await q(`(()=>{
  if(Skydive.cinema||Skydive.air)Skydive.reset()
  state='paused'
  const step=n=>{for(let i=0;i<n;i++){state='play';now+=1/60;tick(1/60);animateWorld(now);hands(1/60);state='paused'}}
  const limbs=()=>[...fieldObjects.values()].filter(o=>o.type==='limb'),r={}
  const v=villagers.find(v=>v.hp&&v.root.visible)||villagers.find(v=>v.hp),c=v.root.position
  place(player,c.x+3,c.z+3);updatePlayer(.016);step(30)
  r.living=villagers.filter(v=>v.hp).length
  // Grenade in a town beside a soldier and a resident.
  const a=actors[2];place(a,c.x+.9,c.z);a.target=null;animateActor(a,.01,0)
  const y=solidY(c.x+.4,c.z)+.06
  addToken(++tokenSerial,0,1,new V(c.x+.45,y,c.z),new V(),0,true);popToken(thrownTokens.get(tokenSerial))
  r.soldier={hp:a.hp,cut:a.cut};r.villagerHp=v.hp;r.limbs=limbs().length
  step(480);r.settled=limbs().every(o=>!o.flight);r.town=TownLife.inspect().residents.length;r.traders=Economy.inspect().traders
  // Pick up a limb that lies in town, then drop it.
  r.pick=''
  for(const o of limbs())for(const t of [0,PI/2,PI,-PI/2]){
   if(/Pick up/.test(r.pick))break
   const l=o.root.position;place(player,l.x+.7*sin(t),l.z+.7*cos(t));yaw=t;pitch=-1.1;updatePlayer(.016);step(8)
   if(!$('pick').hidden)r.pick=$('pickName').textContent
  }
  // Knife kill on a soldier in town, with loose limbs around.
  const k=actors[3];k.hp=100;place(player,c.x+5,c.z+5);weapon=1;yaw=0;pitch=0
  place(k,player.root.position.x,player.root.position.z-1.15);k.root.rotation.y=0;k.target=null;animateActor(k,.01,0);updatePlayer(.016)
  fireWait=0;meleeFX=null;carrying=null;r.before=k.hp;swap=reload=0;unarmed=false;state='play';shoot=true;attack();shoot=false;state='paused';r.kind=takedown?'throat':meleeFX&&meleeFX.kind;step(240);r.after=k.hp;r.cleared=!takedown&&!meleeFX
  return r
 })()`)
 await p.evaluate(()=>window.inspectWorld("state='play';draw();state='paused';0"));await p.screenshot({path:'Checks/Cross.jpg',quality:88})
 console.log(JSON.stringify(out),'errors',JSON.stringify(errors))
 if(errors.length||out.soldier.hp||!out.limbs||!out.settled||!out.kind||out.after||!out.cleared||!/Pick up/.test(out.pick))process.exitCode=1
}finally{await browser.close()}
})().catch(e=>{console.error(String(e.stack).slice(0,900));process.exitCode=1})
