// How the guns handle, measured by stepping the real game a tick at a time.
// node build.cjs --out=Checks/Feel.html --qa && node gun-feel-qa.cjs [--photos]
const {openArena,joinRoom,startMatch}=require('./arena-harness.cjs'),assert=require('node:assert/strict')
const failed=[],check=(name,fn)=>{try{fn();console.log('ok   '+name)}catch(e){failed.push(name);console.log('FAIL '+name+'  '+String(e.message).replace(/\s+/g,' ').slice(0,260))}}
// Everything inside one call runs without the page drawing in between.
const kit=`window.fq={
 gun(i){sanitize();Arsenal.give(i,true);weapon=2;unarmed=false;carrying=null;meleeFX=null;reload=swap=fireWait=zoom=0;stride.block=0;player.hp=100;if(propIndex!==i){propStock[propIndex]=ammo;propIndex=i;compactActive=i!==0}ammo=propCapacity[i];swap=0;GunFeel.reset();runWeight=0},
 go(dt,n=1){for(let k=0;k<n;k++){tick(dt);hands(dt)}},
 home(){const p=window.fq.spot;place(player,p[0],p[1]);yaw=Math.atan2(p[0]-Arena.C.x,p[1]-Arena.C.z);pitch=0},
 until(f,dt,max=4){let t=0;while(!f()&&t<max){window.fq.go(dt);t+=dt}return t}};window.fq.spot=Arena.spots[3];0`
;(async()=>{
 const {browser,all,errors}=await openArena({file:'Checks/Feel.html',width:1280,height:760})
 try{
  const [h,g]=all;await joinRoom(all);await startMatch(all);await g.q("state='paused';0");await h.q(kit)
  const run=s=>h.j(`(()=>{const q=window.fq;${s}})()`)
  const STAR=49 // fires on release after a one second charge: see power-solo-qa.cjs
  const want=await run('return gunCards.map((c,i)=>({name:c.name,kind:GunFeel.kinds[i],aim:GunFeel.aimTime(i),run:GunFeel.sprintTime(i),wait:gunWait[i],auto:gunAuto.has(i)}))')
  for(const hz of [60,144]){
   const t=await run(`return gunCards.map((c,i)=>{q.gun(i);q.home();aim=true;return q.until(()=>zoom>.999998,1/${hz})})`)
   check(`aim times at ${hz} Hz`,()=>t.forEach((v,i)=>assert.ok(v>=want[i].aim-.3/hz&&v<want[i].aim+2.1/hz,want[i].name+' '+v.toFixed(3))))
  }
  const half=await run("q.gun(0);q.home();aim=true;while(zoom<.5)q.go(1/120);const a=zoom;aim=false;q.go(1/120);const b=zoom;aim=true;q.go(1/120);return [a,b,zoom,q.until(()=>zoom>.999998,1/120)]")
  check('letting go halfway returns from that point',()=>assert.ok(half[1]<half[0]&&half[0]-half[1]<.12&&half[2]>half[1]&&half[3]<.2))
  for(const tap of [false,true]){
   const t=await run(`return gunCards.map((c,i)=>{q.gun(i);q.home();keys.add('ShiftLeft');keys.add('KeyW');q.go(1/60,24);const n=ammo,w=runWeight,s=stride.block;inputAction('Mouse0',true);if(${tap}){q.go(1/60);inputAction('Mouse0',false)}const t=q.until(()=>ammo<n,1/60,1);const r=runWeight;sanitize();return [t+${tap?1/60:0},w,r,s]})`)
   check('sprint to fire'+(tap?', from a quick tap':', holding'),()=>t.forEach((v,i)=>{if(i===STAR)return;assert.ok(v[3]>0,'was sprinting');assert.ok(v[0]>want[i].run-.018&&v[0]<want[i].run+.04,want[i].name+' '+v.map(n=>n.toFixed(3)));assert.ok(v[2]<.12,'gun is up '+v[2].toFixed(2))}))
  }
  const rates=[]
  for(const hz of [30,60,144])rates.push(await run(`return [0,2,7,8].map(i=>{q.gun(i);q.home();propCapacity[i];ammo=900;shoot=true;GunFeel.press();attack();const n=ammo;q.go(1/${hz},${hz}*8);sanitize();return (n-ammo)/8*60})`))
  console.log('     rounds a minute at 30/60/144 Hz',JSON.stringify(rates),'wanted',[0,2,7,8].map(i=>Math.round(60/want[i].wait)).join())
  check('the rate of fire does not depend on the frame rate',()=>rates.forEach(r=>r.forEach((v,k)=>assert.ok(Math.abs(v/(60/want[[0,2,7,8][k]].wait)-1)<.02,v+''))))
  // Recoil: one shot, a burst twice over, letting go, and pulling down.
  const kick=await run("return gunCards.map((c,i)=>{q.gun(i);q.home();attack();let top=0,when=0,gone=0,back=0;for(let t=1;t<=120;t++){q.go(1/240);const v=GunFeel.up*180/PI;if(v>top){top=v;when=t/240}if(v<top*.05&&!gone&&t/240>when)gone=t/240;back=Math.max(back,kick);if(!window.settle&&0)break}return [top,when,gone,back,kick]})")
  console.log('     camera rise per shot',kick.map((k,i)=>want[i].name+' '+k[0].toFixed(2)+'°').join(', '))
  check('the rifle climbs 0.3 to 0.5 degrees a shot and settles',()=>{assert.ok(kick[0][0]>.28&&kick[0][0]<.52,kick[0][0]+'');kick.forEach((k,i)=>assert.ok(k[2]<want[i].wait+.42,want[i].name+' '+k[2]))})
  const settle=await run("q.gun(0);q.home();attack();const l=[];for(let t=1;t<=48;t++){q.go(1/240);l.push(kick)}return [l.indexOf(Math.max(...l))/240,l[29],l[47]]")
  check('the gun jumps at once and is settled by 120 ms',()=>assert.ok(settle[0]<=.031&&settle[1]<.02&&settle[2]===0,settle.join()))
  const burst=await run("const one=()=>{q.gun(0);q.home();const l=[];shoot=true;for(let t=0;t<150;t++){q.go(1/60);if(shoot)attack();l.push([GunFeel.up*180/PI,GunFeel.side*180/PI])}sanitize();return l};return [one(),one()]")
  const max=k=>Math.max(...burst[0].map(v=>Math.abs(v[k]))),gap=k=>Math.max(...burst[0].map((v,i)=>Math.abs(v[k]-burst[1][i][k])))
  console.log('     a full burst climbs',max(0).toFixed(2)+'°, drifts',max(1).toFixed(2)+'°; two bursts differ by',gap(0).toFixed(2)+'°',gap(1).toFixed(2)+'°')
  check('recoil follows a path you can learn',()=>{assert.ok(max(0)>1&&max(0)<4);assert.ok(gap(0)<max(0)*.3&&gap(1)<max(1)*.4)})
  const pull=await run("q.gun(0);q.home();shoot=true;for(let t=0;t<60;t++){q.go(1/60);if(shoot)attack();if(t>10)weaponSpring.mouse(0,.0012)}shoot=false;keys.clear();const held=pitch+GunFeel.up;q.go(1/60,60);return [held*180/PI,(pitch+GunFeel.up)*180/PI,pitch*180/PI]")
  check('after pulling down, the view stays where you put it',()=>assert.ok(pull[1]>pull[0]-.7&&pull[1]<=pull[0]+.01,pull.map(v=>v.toFixed(2)).join()))
  // Reload stages.
  const rl=await run("return gunCards.map((c,i)=>{const cut=f=>{q.gun(i);q.home();ammo=1;refill();while(reload&&1-reload/1.56<f)q.go(1/120);const before=ammo;keys.add('ShiftLeft');keys.add('KeyW');q.go(1/60,4);const r=[before,ammo,reload];sanitize();return r};return [cut(.5),cut(.68)]})")
  check('a reload cut short before the magazine is in gives nothing',()=>rl.forEach((r,i)=>assert.deepEqual(r[0],[1,1,0],want[i].name)))
  const cap=await run('return propCapacity');check('after it is in, the rounds count',()=>rl.forEach((r,i)=>assert.deepEqual(r[1],[cap[i],cap[i],0],want[i].name)))
  const swapped=await run("q.gun(0);q.home();ammo=1;refill();while(1-reload/1.56<.65)q.go(1/120);holdSlot(loadout.indexOf(4));const a=[propIndex,propStock[0],reload];return a");check('changing guns after the magazine is in keeps the rounds',()=>assert.deepEqual(swapped,[4,30,0]))
  // Marks.
  const marks=await run("q.gun(0);const look=()=>{hud();const e=$('mark');return [e.style.opacity,e.style.color,+e.firstElementChild.getAttribute('stroke-width'),e.style.transform.replace(/.*scale/,'')]};const out=[];for(const k of ['body','head','kill']){q.go(1/60,60);GunFeel.mark(k);q.go(1/60,1);out.push(look());q.go(1/60,6);out.push(look());q.go(1/60,14);out.push(look())}q.go(1/60,60);GunFeel.mark('kill');GunFeel.mark('body');out.push(look());return out")
  console.log('     marks',JSON.stringify(marks));check('body, head and kill marks look different and end on time',()=>{const o=i=>marks[i][0];assert.equal(new Set([0,3,6].map(i=>marks[i][1])).size,3);assert.ok([0,3,6].every(i=>o(i)==='1')&&[2,5,8].every(i=>o(i)==='0'));assert.ok(marks[3][2]>marks[0][2]);assert.notEqual(marks[6][3],marks[7][3]);assert.equal(marks[9][1],marks[6][1])})
  // Flash, on every gun, and smaller on the sights.
  const flash=await run("return gunCards.map((c,i)=>{const one=ads=>{q.gun(i);q.home();if(ads){aim=true;q.go(1/60,40)}attack();let n=0,size=0;const s=()=>{const f=overlay.getObjectsByProperty('type','Sprite').filter(o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return (o.material.map===glow||o.material.map?.name==='muzzle star')&&o.material.blending===T.AdditiveBlending});if(f.length){n++;size=Math.max(size,f[0].scale.x)}};for(let k=0;k<12;k++){q.go(1/240);s()}return [n/240,size]};return [one(false),one(true)]})")
  check('every gun has a flash of about 30 ms',()=>flash.forEach((f,i)=>assert.ok(i===STAR||f[0][0]>.015&&f[0][0]<.036,want[i].name+' '+f[0])))
  check('the flash is half the size when aiming',()=>flash.forEach((f,i)=>assert.ok(!f[1][0]||Math.abs(f[1][1]/f[0][1]-.5)<.06,want[i].name+' '+f[1])))
  // Sound.
  const sound=await run(`startAudio();for(let i=0;i<80;i++)GunSound.step();const ear=b=>{const d=b.getChannelData(0);let e=0,z=0,p=0,bad=0;for(let i=0;i<d.length;i++){if(!Number.isFinite(d[i]))bad++;e+=d[i]*d[i];p=Math.max(p,Math.abs(d[i]));if(i&&d[i]*d[i-1]<0)z++}return [Math.sqrt(e/d.length),z/d.length*audio.sampleRate/2,p,bad]};
   const out={};for(const [l,ks] of [['crack',['rifle','light','heavy']],['thump',['rifle','light','heavy']],['works',['auto','bolt','pump','wheel','break']],['tail',['open','closed']]])for(const k of ks)out[l+' '+k]=Array.from({length:5},(_,n)=>ear(GunSound.buffer(l,k,n)));return out`)
  for(const [k,v] of Object.entries(sound))console.log('     '+k.padEnd(12),'loudness',v.map(x=>x[0].toFixed(3)).join(' '),' pitch',v.map(x=>Math.round(x[1])).join(' '))
  check('all sound layers are clean, and their five versions differ',()=>{for(const [k,v] of Object.entries(sound)){assert.ok(v.every(x=>!x[3]&&x[2]<=1.01&&x[0]>.004),k);assert.equal(new Set(v.map(x=>x[0].toFixed(5))).size,5,k)}})
  const mix=await run("return [0,5,15,30,60].map(d=>GunSound.levels(d,false,false)).concat(GunSound.levels(15,false,true),GunSound.levels(0,true,false))")
  check('distance and walls dull the sound',()=>{for(let i=1;i<5;i++){assert.ok(mix[i].cutoff<mix[i-1].cutoff&&mix[i].crack<mix[i-1].crack)}assert.ok(mix[5].cutoff<mix[2].cutoff*.4);assert.ok(mix[4].tail/mix[4].crack>mix[0].tail/mix[0].crack*2)})
  await run("for(let i=0;i<gunCards.length;i++)for(const d of [0,20])GunSound.play({gun:i,dist:d,blocked:d>0});return 1")
  // How fast each gun kills in a duel, at 8 m, hitting the body every time.
  const table=await run("return gunCards.map((c,i)=>{const p=gunPellets[i]?.[0]||1,n=Arena.power(i,41,8)*p,k=n>0?Math.ceil(100/n-1e-9):0;return [c.name,GunFeel.kinds[i],Math.round(n),k,k?Math.round((k-1)*gunWait[i]*1000):null,gunAuto.has(i),gunTier[i]]})")
  console.log('     gun            damage  hits  time to kill');for(const r of table)if(r[3])console.log('     '+r[0].padEnd(14),String(r[2]).padStart(5),String(r[3]).padStart(5),String(r[4]).padStart(8)+' ms')
  check('automatic guns kill in 200 to 350 ms',()=>table.filter(r=>r[5]&&r[3]&&r[6]<5).forEach(r=>assert.ok(r[4]>=200&&r[4]<=350,r[0]+' '+r[4])))
  if(process.argv.includes('--photos'))for(const [i,n] of [[0,'rifle'],[2,'smg'],[5,'trench'],[8,'hammer'],[4,'magnum'],[7,'viper']])for(const ads of [false,true]){
   await run(`state='play';q.gun(${i});q.home();$('hud').hidden=false;if(${ads}){aim=true;q.go(1/60,50)}attack();q.go(1/240,4);hud();state='paused';refreshWorld=true;return 1`);await h.p.waitForTimeout(150);await h.shot('feel-'+n+(ads?'-ads':''));await h.q("state='play';sanitize();0")
  }
  check('no page errors',()=>assert.deepEqual(errors,[]))
 }finally{await browser.close()}
 if(failed.length)process.exit(1);console.log('gun feel checks passed')
})().catch(e=>{console.error(e);process.exit(1)})
