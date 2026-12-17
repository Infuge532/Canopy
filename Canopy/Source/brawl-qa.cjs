const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true})
 try{
 const p=await b.newPage({viewport:{width:1280,height:720}})
 let errors=[]
 p.on('pageerror',e=>{if(errors.length<2)console.log(e.stack.slice(0,420));errors.push(e.message)})
 p.on('console',m=>{if(m.type()==='error'){if(errors.length<2)console.log(m.text().slice(0,330));errors.push(m.text().slice(0,180))}})
 await p.goto(require('url').pathToFileURL(process.cwd()+'/Checks/'+(process.argv[2]||'After')+'.html').href,{timeout:100000})
 await p.waitForFunction(()=>window.inspectWorld&&document.querySelector('#load').hidden,null,{timeout:105000})
 const q=s=>p.evaluate(x=>window.inspectWorld(x),s),shot=label=>p.screenshot({path:'Checks/'+label+'.jpg',quality:90})
 await q("startBasin('classic');patrols=false;requestPlay(true);prefs.effects=0;setEffectsMode();prefs.cap=30;prefs.immortal=true;refreshWorld=true")
 await p.keyboard.press('0')
 await p.waitForFunction(()=>window.inspectWorld("unarmed&&swap===0&&fists.every(o=>o.palm.visible)"))
 await p.waitForTimeout(300);await shot('Unarmed')
 let checks=await q(`(()=>{
 let a=actors[1],v=player.root.position.clone(),checks=[],n=0
 const check=(b,name)=>{if(!b)throw Error(name);checks.push(name)}
 let frame=()=>{tick(1/60);hands(1/60);n++}
 yaw=pitch=0;updatePlayer(0)
 place(a,v.x,v.z-1.16);a.root.rotation.y=PI;animateActor(a,1/60,0)
 inputAction('Mouse2',true);check(clinch?.a===a,'grapple')
 for(let i=0;i<14;i++)frame()
 inputAction('Mouse0',true)
 for(let i=0;i<39;i++)frame()
 check(a.hp<100&&a.hp>0,'animated strike')
 inputAction('Mouse0',false);inputAction('Mouse2',false);frame()
 check(!clinch,'release')
 a.hp=100;place(a,v.x,v.z-1.05);a.root.rotation.y=PI;animateActor(a,.02,0);exchange=null
 inputAction('Mouse2',true);inputAction('Mouse0',true)
 for(let i=0;i<135;i++)frame()
 check(!a.hp&&a.fall&&!clinch,'repeat and release')
 inputAction('Mouse0',false);inputAction('Mouse2',false)
 inputAction('Digit0',true);inputAction('Digit0',false);check(!unarmed&&weapon===2,'restore equipment')
 let seen=new Set(),prev=-1
 contactDeck=[]
 for(let j=0;j<10;j++){
  resetRound();equip(1);swap=0;fireWait=0;yaw=pitch=0;updatePlayer(0)
  place(a,v.x,v.z-1.12);a.root.rotation.y=PI;animateActor(a,.02,0)
  inputAction('Mouse0',true);let fx=meleeFX
  if(!fx||fx.style===prev)throw Error('deck')
  prev=fx.style;seen.add(fx.style)
  for(let i=0;i<96;i++){if(i===28)inputAction('Mouse0',false);frame()}
  if(!fx.contact||a.hp||meleeFX)throw Error('contact '+j+' '+[fx.contact,a.hp,!!meleeFX])
 }
 check(seen.size===5,'five styles without adjacent repetition')
 resetRound();check(!unarmed&&!clinch&&!exchange&&!meleeFX,'reset')
 return {checks,n}
 })()`)
 console.log(checks);assert.deepEqual(errors,[])
 fs.writeFileSync('Checks/brawl.json',JSON.stringify({checks,errors},null,2))
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,550));process.exitCode=1})
