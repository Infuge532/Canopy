// 2.25.0 Hearing (src/hearing.js): a practice PvP match against a bot, with the
// shared hearing path spied on. node build.cjs --out=Checks/Hear.html --qa && node hearing-qa.cjs
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),path=require('path'),url=require('url')
const local=path.join(os.homedir(),'Downloads/Google Chrome.app/Contents/MacOS/Google Chrome')
const failed=[],check=(name,fn)=>{try{fn();console.log('ok   '+name)}catch(e){failed.push(name);console.log('FAIL '+name+'  '+String(e.message).replace(/\s+/g,' ').slice(0,400))}}
;(async()=>{
 const b=await chromium.launch({...(fs.existsSync(local)?{executablePath:local}:{channel:'chrome'}),headless:true,args:['--use-angle=metal','--enable-gpu','--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling','--disable-renderer-backgrounding']})
 const errors=[]
 try{
  const p=await (await b.newContext({viewport:{width:1280,height:760}})).newPage()
  p.on('pageerror',e=>{console.log('PAGE',e.stack.slice(0,600));errors.push(e.message)})
  p.on('console',m=>{if(m.type()==='error'){console.log('CONSOLE',m.text().slice(0,300));errors.push(m.text())}})
  await p.goto(url.pathToFileURL(path.resolve('Checks/Hear.html')).href+'?classic',{timeout:95000})
  await p.waitForFunction(()=>window.inspectWorld&&document.querySelector('#load').hidden,null,{timeout:150000})
  const q=s=>p.evaluate(x=>window.inspectWorld(x),s),j=async s=>JSON.parse(await q('JSON.stringify('+s+')'))
  const until=async(s,ms=30000)=>{try{await p.waitForFunction(x=>!!window.inspectWorld(x),s,{timeout:ms});return true}catch{return false}}
  await q("startAudio();prefs.immortal=true;0")
  await q("Arena.open('pvp-practice','','Juniper');0");await until("!$('pvpRoom').hidden&&Arena.room.players.size===2")
  await q("Arena.room.map='yard';0")
  // Spy on the shared path before anything plays.
  await q(`window.heard={steps:[],lands:0,reloads:0,swaps:0,ducks:0,own:[]};
   {const H=Hearing,st=H.step,l=H.land,o=H.own,lo=H.loud;
    Hearing.step=(...a)=>{heard.steps.push([a[1],a[2],!!a[3],+a[0].distanceTo(camera.position).toFixed(1),H.between(camera.position,a[0].clone().setY(a[0].y+.4))]);return st(...a)}
    Hearing.land=(...a)=>{heard.lands++;return l(...a)};Hearing.own=(...a)=>{heard.own.push(a[4]);return o(...a)};Hearing.loud=(...a)=>{heard.ducks++;return lo(...a)}};0`)
  // The functions inside the module call each other directly, so the spies above
  // see calls from outside (CharacterCore via track -> step is internal). Spy track too.
  await q(`{const t=Hearing.track;window.tracked=0;Hearing.track=(...a)=>{tracked++;return t(...a)}};0`)
  await q("for(const x of Arena.room.players.values())x.ready=true;Arena.again();0")
  const playing=await until("state==='play'&&Arena.room.phase==='play'",40000)
  check('a practice match starts',()=>assert.ok(playing))
  await p.waitForTimeout(16000)
  // Walk our own player forward for a few seconds so our steps play.
  // The bot may drop us first, which lets go of the keys: press again until we have really walked 4 m.
  const at=()=>j('[camera.position.x,camera.position.z]');let walked=0,was=await at()
  for(let i=0;i<50&&walked<4;i++){await p.keyboard.up('KeyW');await p.keyboard.down(i%8<4?'KeyW':'KeyS');await p.waitForTimeout(500);const now=await at(),d=Math.hypot(now[0]-was[0],now[1]-was[1]);if(d<6)walked+=d;was=now;await p.keyboard.up('KeyS')}
  await p.keyboard.up('KeyW');check('our player walks',()=>assert.ok(walked>=4,'walked '+walked))
  await q('fxShot(false);0');const ducked=await q('Hearing.ducked')
  const r=await j(`({tracked,voices:Hearing.voices,steps:heard.steps.length,surfaces:[...new Set(heard.steps.map(s=>s[1]))],gaits:[...new Set(heard.steps.map(s=>s[0]))],far:Math.max(0,...heard.steps.map(s=>s[3])),occl:Math.max(0,...heard.steps.map(s=>s[4])),own:[...new Set(heard.own)],ownN:heard.own.length,ducks:heard.ducks,ctx:audio?.state,map:Arena.room.map})`)
  console.log('    ',JSON.stringify(r))
  // Direct checks of the parts.
  const parts=await j(`(()=>{const L=DUEL_LOTS.find(l=>l.id==='yard'),out={};
    for(let i=0;i<60;i++){const x=L.x-L.hw+ (i%10+.5)*L.hw/5,z=L.z-L.hd+Math.floor(i/10+.5)*L.hd/3,y=deckHeight(x,z)??0,s=Hearing.surfaceAt(x,y,z);out[s]=(out[s]||0)+1}
    const P=player.root.position.clone(),wall=compound.find(o=>o.high-o.low>2&&o.w>1);
    let through=-1;if(wall){const a=new V(wall.x+wall.c*0-wall.s*(wall.d+1.5),wall.low+1,wall.z+wall.s*0+wall.c*(wall.d+1.5)),c=new V(wall.x+wall.s*(wall.d+1.5),wall.low+1,wall.z-wall.c*(wall.d+1.5));through=Hearing.between(a,c)}
    return {surfaces:out,gait:[Hearing.gait(6.5,0,0),Hearing.gait(4.8,0,0),Hearing.gait(3.2,0,0),Hearing.gait(2,1,0),Hearing.gait(.5,1,1)],through,floor:Hearing.between(new V(0,0,0),new V(3,3,0))}})()`)
  console.log('    ',JSON.stringify(parts))
  check('no page errors',()=>assert.equal(errors.length,0,errors.slice(0,3).join(' | ')))
  check('the audio context runs',()=>assert.equal(r.ctx,'running'))
  check('every character goes through the shared path',()=>assert.ok(r.tracked>100,'tracked '+r.tracked))
  check('the bot is heard stepping',()=>assert.ok(r.steps>5,'steps '+r.steps))
  check('own steps play with a surface',()=>assert.ok(r.ownN>=1,'own '+r.ownN))
  check('gaits map sprint/run/walk/crouch/prone',()=>assert.deepEqual(parts.gait,['sprint','run','walk','crouch','prone']))
  check('the Yard has more than one surface underfoot',()=>assert.ok(Object.keys(parts.surfaces).length>=2,JSON.stringify(parts.surfaces)))
  check('a wall between muffles',()=>assert.ok(parts.through>=1,'through '+parts.through))
  check('a storey apart counts as a floor',()=>assert.equal(parts.floor,1))
  check('gunfire ducks the quiet layer',()=>assert.ok(r.ducks>0&&ducked,'ducks '+r.ducks+' '+ducked))
  check('voices are released',()=>assert.ok(r.voices<26))
  await p.screenshot({path:'Checks/hearing.jpg',type:'jpeg',quality:80})
 }finally{await b.close()}
 console.log(failed.length?'\n'+failed.length+' failed':'\nall passed');process.exit(failed.length?1:0)
})()
