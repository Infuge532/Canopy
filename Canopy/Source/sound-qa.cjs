// 2.27: the recorded sounds, in the running game: node sound-qa.cjs <qa build> [guns|meridian|drydock|laststop]
// guns: all fifty are there, play clean and no two alike; every power has its sound.
// a map: its own beds, rooms, echo and scenery; steps get louder as they come nearer.
// Each run also records what the speakers got to Checks/sound-<part>.webm.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),path=require('path'),url=require('url')
const file=process.argv[2]||'Checks/Hear.html',part=process.argv[3]||'guns'
const local=path.join(os.homedir(),'Downloads/Google Chrome.app/Contents/MacOS/Google Chrome')
const failed=[],check=(name,fn)=>{try{fn();console.log('ok   '+name)}catch(e){failed.push(name);console.log('FAIL '+name+'  '+String(e.message).replace(/\s+/g,' ').slice(0,500))}}
;(async()=>{
 const b=await chromium.launch({...(fs.existsSync(local)?{executablePath:local}:{channel:'chrome'}),headless:true,args:['--use-angle=metal','--enable-gpu','--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling','--disable-renderer-backgrounding']})
 const errors=[]
 try{
  const p=await (await b.newContext({viewport:{width:1000,height:620}})).newPage()
  p.on('pageerror',e=>{console.log('PAGE',e.stack.slice(0,500));errors.push(e.message)})
  p.on('console',m=>{if(m.type()==='error'||/Sound bank|Map sound/.test(m.text())){console.log('CONSOLE',m.text().slice(0,300));errors.push(m.text())}})
  await p.goto(url.pathToFileURL(path.resolve(file)).href+'?classic',{timeout:95000})
  await p.waitForFunction(()=>window.inspectWorld&&document.querySelector('#load').hidden,null,{timeout:150000})
  const q=s=>p.evaluate(x=>window.inspectWorld(x),s),j=async s=>JSON.parse(await q('JSON.stringify('+s+')'))
  const until=(s,ms=60000)=>p.waitForFunction(x=>!!window.inspectWorld(x),s,{timeout:ms,polling:200})
  await q('startAudio();prefs.immortal=true;0');await until("['steps','kit','guns','fx'].every(k=>SoundBank.banks.includes(k))")
  await q(`{const d=audio.createMediaStreamDestination();muffle.connect(d);window.rec=new MediaRecorder(d.stream,{audioBitsPerSecond:160000});window.bits=[];rec.ondataavailable=e=>bits.push(e.data);
    // Every sample is kept, so a busy page cannot miss a shot.
    window.loudest=ms=>new Promise(done=>{const n=audio.createScriptProcessor(4096,1,1);let top=0;n.onaudioprocess=e=>{const v=e.inputBuffer.getChannelData(0);for(let i=0;i<4096;i+=512){let s=0;for(let k=0;k<512;k++)s+=v[i+k]**2;top=Math.max(top,s/512)}};master.connect(n);n.connect(audio.destination);setTimeout(()=>{master.disconnect(n);n.disconnect();done(Math.sqrt(top))},ms)})};0`)
  if(part==='guns'){
   const have=await j("propNames.map((_,i)=>[SoundBank.index['g'+i]?.cuts.length||0,SoundBank.index['g'+i+'f']?.cuts.length||0])")
   check('all fifty guns have three close takes and a far one',()=>{assert.equal(have.length,50);for(const [i,h] of have.entries())assert.deepEqual(h,[3,1],'gun '+i)})
   const pick=await j(`(()=>{const out=[];for(let i=0;i<50;i++){const e=SoundBank.index['g'+i],[a,l]=e.cuts[0],r=e.buffer.sampleRate,d=e.buffer.getChannelData(0).subarray(a*r|0,(a+l)*r|0),row=[];let bad=0,peak=0;for(const x of d){if(!Number.isFinite(x))bad++;peak=Math.max(peak,Math.abs(x))}
     for(const [t,n] of [[0,.02],[.02,.05],[.07,.1],[.17,.2],[.4,.4]]){const s=d.subarray(t*r|0,(t+n)*r|0);for(const f of [90,180,360,720,1400,2800,5600]){let lo=0,m=0,e=0;const k=1-Math.exp(-2*Math.PI*f/r),h=1-Math.exp(-Math.PI*f/r);let l2=0;for(const x of s){lo+=(x-lo)*k;l2+=(lo-l2)*h;e+=(lo-l2)**2}row.push(+Math.max(-60,10*Math.log10(e/Math.max(1,s.length)+1e-9)).toFixed(1))}}out.push({row,bad,peak})}return out})()`)
   check('every shot is clean: no bad samples, never silent, never square',()=>{for(const [i,g] of pick.entries())assert.ok(!g.bad&&g.peak>.4&&g.peak<=1.12,i+' '+g.bad+' '+g.peak)})
   let near=[99,0,0];for(let a=0;a<50;a++)for(let c=a+1;c<50;c++){const d=Math.sqrt(pick[a].row.reduce((s,x,i)=>s+(x-pick[c].row[i])**2,0)/pick[a].row.length);if(d<near[0])near=[d,a,c]}
   console.log('     most alike:',near[1],near[2],near[0].toFixed(1)+' dB apart');check('no two guns sound the same',()=>assert.ok(near[0]>1.5,near.join()))
   await q('rec.start();0')
   const loud=[];for(const i of [0,7,2,1,3,4,5,8,35,11,15,47,48,49]){const [v]=await Promise.all([p.evaluate(()=>window.loudest(700)),(async()=>{await p.waitForTimeout(100);await q(`fxShot(false,0,1,${i});0`)})()]);loud.push([i,+v.toFixed(3)]);await p.waitForTimeout(i>30||i===3?900:250)}
   console.log('     loudness at the ear',JSON.stringify(loud));check('shots are loud',()=>{for(const [i,v] of loud)assert.ok(v>.08,'gun '+i+' '+v)})
   const seen=await j("[...'hole blow lightning flame flare fall star ghostOn ghostOff tide whine nail hook thorn frost decoy charge'.split(' ')].filter(n=>!SoundBank.has(n))")
   check('every power has its sound',()=>assert.deepEqual(seen,[]))
   await q("{const at=camera.position.clone().add(new V(4,0,-6).applyQuaternion(camera.quaternion));powerSound('hole',at,1.1);setTimeout(()=>powerSound('blow',at,1.3),2600)};0");await p.waitForTimeout(4800)
   const mix=await j("[0,5,15,30,60].map(d=>GunSound.levels(d,false,false)).concat(GunSound.levels(15,false,true))")
   check('distance hands over to the far recording and dulls it; walls dull it more',()=>{for(let i=1;i<5;i++)assert.ok(mix[i].near<mix[i-1].near&&mix[i].cutoff<mix[i-1].cutoff);assert.ok(mix[0].far===0&&mix[4].near<.01&&mix[4].far>.3&&mix[5].cutoff<mix[2].cutoff*.4)})
  }else{
   await q("Arena.open('pvp-practice','','Juniper');0");await until("!$('pvpRoom').hidden&&Arena.room.players.size===2")
   await q(`Arena.room.map='${part}';for(const x of Arena.room.players.values())x.ready=true;Arena.again();0`);await until("state==='play'&&Arena.room.phase==='play'",90000)
   await until(`MapSound.on==='${part}'&&SoundBank.has('drip')`)
   await p.waitForTimeout(3500);const jungle=await q('ambBus.gain.value');check('the map has its own sound, and the jungle is off',()=>assert.ok(jungle<.1,'jungle '+jungle))
   const walk=await j(`(()=>{const L=DUEL_LOTS.find(l=>l.id==='${part}'),out={},y=L.y||0;for(let u=-17;u<18;u+=1.5)for(let w=-25;w<26;w+=1.5)for(const h of DuelMaps.get('${part}').levelsAt(u,w)){const r=MapSound.MAPS['${part}'].where(u,w,h-y)[0],s=Hearing.surfaceAt(L.x+u,h,L.z+w);(out[r]??={})[s]=(out[r][s]||0)+1}return out})()`)
   console.log('     floors by room',JSON.stringify(walk));check('several rooms and several floors',()=>assert.ok(Object.keys(walk).length>=3&&new Set(Object.values(walk).flatMap(Object.keys)).size>=3))
   const calls=await q("window.called={};{const pl=SoundBank.play;SoundBank.play=(n,...a)=>{called[n]=(called[n]||0)+1;return pl(n,...a)}};rec.start();0");void calls
   // Move an ear round the map: hold the camera still in each room.
   const L=await j(`(()=>{const L=DUEL_LOTS.find(l=>l.id==='${part}');return [L.x,L.y||0,L.z]})()`)
   const spots=part==='laststop'?[['platform',-7,1.5,8],['car',-15,1.5,5],['tunnel',8,1.5,5],['ticket',-8,5.4,3]]:part==='meridian'?[['hall',0,1.5,4],['rooms',-14,1.5,10],['garden',9,1.5,14],['pool',13,0,0]]:[['hold',0,1.5,8],['dock',-7,-1.1,2],['deck',0,4.7,15]]
   for(const [room,u,h,w] of spots){const r=await p.evaluate(async([x,y,z])=>{const c=window.inspectWorld;c(`window.ear=new V(${x},${y},${z});window.heldAt??=(()=>{const g=camera.updateMatrixWorld.bind(camera);camera.updateMatrixWorld=(...a)=>{if(window.ear)camera.position.copy(window.ear);return g(...a)};return 1})();0`);await new Promise(r=>setTimeout(r,2600));return c("JSON.stringify([MapSound.room,MapSound.beds.map(g=>+g.gain.value.toFixed(2))])")},[L[0]+u,L[1]+h,L[2]+w]);console.log('     '+room,r);check('stands in the '+room,()=>assert.equal(JSON.parse(r)[0],room))
    for(const d of [14,7,2.5])for(let i=0;i<3;i++){await q(`Hearing.step(ear.clone().add(new V(0,-1.5,-${d})),'run',Hearing.surfaceAt(ear.x,ear.y-1.5,ear.z),false,null);0`);await p.waitForTimeout(290)}
    await q("GunSound.play({gun:7,level:.67});0");await p.waitForTimeout(900)}
   const g=await j("[1,3,6,12,20,35,50].map(d=>Hearing.carry(d,65))");console.log('     run heard at 1,3,6,12,20,35,50 m',g.map(x=>(20*Math.log10(x)).toFixed(0)+' dB').join(' '))
   check('proximity: every few metres closer is clearly louder',()=>{for(let i=1;i<g.length;i++)assert.ok(g[i]<g[i-1]*.85);assert.ok(g[0]/g[3]>2.3)})
   const c=await j('called');console.log('     heard',JSON.stringify(c));check('the map makes its own noises',()=>assert.ok((c.drip||0)>2))
   const v=await q('Hearing.voices');check('not too many at once',()=>assert.ok(v<26,'voices '+v))
   await q('window.ear=null;0');await p.screenshot({path:`Checks/sound-${part}.jpg`,type:'jpeg',quality:75})
  }
  const wav=await p.evaluate(()=>new Promise(done=>{rec.onstop=()=>{const f=new FileReader();f.onload=()=>done(f.result.split(',')[1]);f.readAsDataURL(new Blob(bits))};rec.stop()}));fs.writeFileSync(`Checks/sound-${part}.webm`,Buffer.from(wav,'base64'))
  check('no page errors',()=>assert.equal(errors.length,0,errors.slice(0,3).join(' | ')))
 }finally{await b.close()}
 console.log(failed.length?'\n'+failed.length+' failed':'\nall passed');process.exit(failed.length?1:0)
})().catch(e=>{console.error(e);process.exit(1)})
