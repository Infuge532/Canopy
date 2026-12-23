// 2.32: the train on Last Stop, in a real practice 2v2: node laststop-qa.cjs <qa build>
// OFF=1.6 or -1.6 stands the player at either side of the track.
const {openArena}=require('./arena-harness.cjs'),assert=require('node:assert/strict');(async()=>{const {browser,errors,all}=await openArena({file:process.argv[2]||'Checks/LS.html',names:['Juniper'],width:1280,height:720}),c=all[0],bad=[]
const ck=(n,f)=>{try{f();console.log('ok   '+n)}catch(e){bad.push(n);console.log('FAIL '+n+'  '+String(e.message).replace(/\s+/g,' ').slice(0,300))}}
try{
 await c.q("Object.assign(prefs,profiles.ultra);prefs.cameraStyle=2;applySettings(false);prefs.immortal=false;prefs.cap=60;Arena.open('pvp-practice','','Juniper');0");await c.until("!$('pvpRoom').hidden&&Arena.room.players.size===2")
 await c.q("$('pvpTwo').click();0");await c.p.waitForTimeout(200);for(let i=0;i<2;i++){await c.q("document.querySelectorAll('.pvpAddBot')[0]?.click();0");await c.p.waitForTimeout(150)}
 await c.q("$('pvpLaststop').click();0");await c.q("for(const x of Arena.room.players.values())x.ready=true;Arena.again();0")
 ck('a 2v2 starts on Last Stop',()=>0);await c.until("state==='play'&&Arena.room.phase==='play'",40000);await c.until("!Arena.locked()",20000)
 await c.q("window.L=DuelMaps.get('laststop');window.OFF="+(process.env.OFF||0)+";window.LY=DUEL_LOTS.find(l=>l.id==='laststop').y;0")
 // stand the player on the track and bring the train
 await c.q("setInterval(()=>{if(player.hp>0&&!window.HP)player.hp=100},10);player.hp=100;place(player,L.X-.6,L.Z+2);player.root.position.y=LY-1.1;window.T0=30000;window.Q0=performance.now();{const st=Match.frozen;}window.CLK=setInterval(()=>{LastStopTrain.force(T0+performance.now()-Q0)},8);0")
 const see=await c.j("(()=>{const s=LastStopTrain.at(41500);return [s.on,s.w,s.dir,LastStopTrain.PASS]})()");console.log('     at 41.5 s',JSON.stringify(see))
 await c.q("T0=37400;Q0=performance.now();0");await c.p.waitForTimeout(1300);await c.shot('train-a')
 const before=await c.j("[player.hp,player.root.position.y-LY,LastStopTrain.at().on]");console.log('     on the track, before',JSON.stringify(before));ck('the track is safe until it comes',()=>assert.ok(before[0]>0&&!before[2]))
 await c.q("place(player,L.X-.6,L.Z+2);player.root.position.set(L.X-.6+OFF,LY-1.1,L.Z+2);window.HP=setInterval(()=>{if(player.hp>0){player.hp=100}if(player.hp<=0&&$('downCause').textContent==='Hit by the train')window.HIT??=[LastStopTrain.at().w]},10);window.TR=[];window.TI=setInterval(()=>{const s=LastStopTrain.at(),p=player.root.position;TR.push([+s.w.toFixed(0),s.on?1:0,+(p.x-L.X).toFixed(2),+(p.y-LY).toFixed(2),+(p.z-L.Z).toFixed(1),player.hp,Arena.locked()?1:0,state])},250);0");const died=await c.until("window.HIT",12000);await c.p.waitForTimeout(350);const at=await c.j("[LastStopTrain.at().w,player.root.position.z-L.Z]");ck('the train kills a player on the track',()=>assert.ok(died));console.log('     nose at',await c.j('window.HIT||0'),'half length',await c.j('LastStopTrain.HALF'))
 console.log('     feed',(await c.q("document.body.innerText.match(/[^\\n]*train[^\\n]*/gi)?.join(' | ')||''")))
 console.log(JSON.stringify(await c.j('TR.slice(-22)')));await c.shot('train-b')
 // rounds stop at the train only while it is there
 await c.q("clearInterval(HP);clearInterval(CLK);LastStopTrain.force(42300);LastStopTrain.pose(LastStopTrain.at(42300));0")
 const ray=async()=>c.j("(()=>{const s=LastStopTrain.at(),from=new V(L.X-3.4,LY+1.2,L.Z+clamp(s.w,-9,9)),d=new V(1,0,0);return +wallRay(from,d,7).toFixed(2)})()")
 const a=await ray();await c.q("LastStopTrain.force(20000);LastStopTrain.pose(LastStopTrain.at(20000));0");const b=await ray();console.log('     a shot across the track goes',a,'m with the train in,',b,'m without');ck('the train stops rounds, and only while it is there',()=>{assert.ok(a<3);assert.ok(b>4)})
 await c.until("[...Bots.all.values()].some(b=>b.alive)&&!Match.frozen()",9000);await c.q("LastStopTrain.force(42600);window.BT=[...Bots.all.values()].find(b=>b.alive);window.BI=setInterval(()=>{if(BT.alive){BT.x=L.X-.6;BT.y=LY-1.1;BT.z=L.Z}},5);0");const bk=await c.until('!BT.alive',4000);await c.q('clearInterval(BI);0');ck('the train kills a bot on the track',()=>assert.ok(bk))
 // bots will not step down when one is due
 const r=await c.j("(()=>{LastStopTrain.force(39000);const a=LastStopTrain.danger();LastStopTrain.force(20000);const b=LastStopTrain.danger();LastStopTrain.force(null);return [a,b]})()");ck('bots know when one is due',()=>assert.deepEqual(r,[true,false]))
 ck('no page errors',()=>assert.deepEqual(errors.slice(0,4),[]))
}catch(e){console.log('FAIL stopped '+String(e.stack).slice(0,700))}process.exit(bad.length?1:0)})()
