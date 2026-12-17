// node build.cjs --out=Checks/Patrol200.html --qa && node patrol-qa.cjs
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 let report={ok:false,errors:[]}
 try{
 const page=await browser.newPage({viewport:{width:1120,height:704}})
 page.on('pageerror',e=>{console.log(e.message);report.errors.push(e.message)})
 page.on('console',m=>{if(m.type()==='error'){report.errors.push(m.text().slice(0,570));console.error(report.errors.at(-1))}})
 await page.goto(require('url').pathToFileURL(process.cwd()+'/'+(process.argv[2]||'Checks/Patrol200.html')).href,{timeout:90000})
 await page.waitForFunction(()=>document.getElementById('load').hidden||document.getElementById('load').textContent.includes('Could not load'),null,{timeout:90000})
 assert.deepEqual(report.errors,[])
 const qa=code=>page.evaluate(s=>window.inspectWorld(s),code)

 const q=qa
 await q("startBasin('classic');patrols=false;entrance=14;requestPlay(true);prefs.cap=30;refreshWorld=true")
 const photo=async name=>{await page.waitForTimeout(440);await page.screenshot({path:'Checks/patrol-'+name+'.jpg',quality:94})}

 await q("window.testPatrol=actors[1];window.arrange=()=>{let a=testPatrol;place(a,-140,98);a.root.rotation.y=Math.PI;place(player,-140,101.4);yaw=0;pitch=-.15;updatePlayer(0);a.root.updateMatrixWorld(true);a.target=null;return a};arrange();window.contactAt=(y,side=0)=>{let a=testPatrol,o=camera.position,t=a.root.position.clone().add(new V(side,y,0));return clothRay(a,new T.Ray(o,t.sub(o).normalize()),8)};state='paused';$('hud').hidden=true;overlay.visible=false;refreshWorld=true")
 report.contacts=await q("(()=>[.38,.5,1.1,1.27,1.41].map(h=>[-.22,-.14,0,.14,.22].map(x=>{let p=contactAt(h,x);return p?[p.part,p.anchor[0]]:null})))()")
 console.log('contacts',JSON.stringify(report.contacts).slice(0,390))
 report.leg=await q("let a=arrange(),p=contactAt(.41,-.18)||contactAt(.45,.17);if(!p)throw Error('leg contact missing');seed=17;damage(a,p.value,player,p.point,p);followCloth(a);[a.hp,a.condition.leg,conditionStride(a),a.wounds.length,a.wounds[0].obj.getWorldPosition(new V()).distanceTo(p.point)]")
 console.log('Leg',report.leg)
 assert(report.leg[0]>0&&report.leg[1]!==0&&report.leg[2]<.7&&report.leg[3]===1&&report.leg[4]<.005)
 report.follow=await q("let a=testPatrol;let m=a.wounds[0],p=skinPoint(m);for(let i=0;i<40;i++){animateActor(a,.016,1.6);followCloth(a)};let s=skinPoint(m);[s.distanceTo(p),s.distanceTo(m.obj.getWorldPosition(new V()))]")
 assert(report.follow[0]>.01&&report.follow[1]<.004)
 report.torso=await q("let a=arrange();resolveAttack(false);followCloth(a);[a.hp,a.condition?.body,a.wounds.length,conditionStride(a)]")
 console.log('Torso',report.torso)
 assert(report.torso[0]>0&&report.torso[1]&&report.torso[2]&&report.torso[3]<1)
 report.distribution=await q("(()=>{let a=arrange(),y=0,cover=0,p=contactAt(1.26);for(let i=0;i<500;i++){clearCondition(a);noteCondition(a,player,{part:0});if(a.condition.yielded)y++;if(a.condition.retreat)cover++}return [y,cover]})()")
 console.log('Counts',report.distribution)
 assert(report.distribution[0]>=25&&report.distribution[0]<=79&&report.distribution[1]>50)
 await q("let a=arrange(),p=contactAt(1.23);for(let i=0;i<400;i++){clearCondition(a);noteCondition(a,player,p);if(a.condition.yielded)break}a.hp=59;window.simPatrol=t=>{for(let j=0;j<t*60;j++){thinkAI(a,1/60);followCloth(a)};refreshWorld=true};simPatrol(1.31)")
 await photo('yield')
 report.yielded=await q("let a=testPatrol;let data=JSON.parse(JSON.stringify(encodeCondition(a)));place(a,-140,98);restoreCondition(a,data);[a.condition.yielded,!!a.discard,!a.prop.visible,a.wounds.length,Math.abs(a.discard.position.y-solidY(a.discard.position.x,a.discard.position.z))]")
 console.log('Yield',report.yielded)
 assert.deepEqual(report.yielded.slice(0,4),[true,true,true,1])
 assert(report.yielded[4]<.14)
 report.flight=await q("let a=testPatrol;a.root.position.set(-8,solidY(-8,16),16);a.post=a.root.position.clone();a.condition.goal=[-8,1,21];let p=a.root.position.clone();simPatrol(1.4);[p.distanceTo(a.root.position),!a.target,!a.prop.visible]")
 console.log('Flight',report.flight)
 assert(report.flight[0]>.18&&report.flight[1]&&report.flight[2])
 assert(await q("let a=arrange();!a.condition&&!a.discard&&!a.wounds.length&&a.prop.visible"))
 assert.deepEqual(report.errors,[]);report.ok=true
 fs.writeFileSync('Checks/patrol200.json',JSON.stringify(report,null,2))
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
