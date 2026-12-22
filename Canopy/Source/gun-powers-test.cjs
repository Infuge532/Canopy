// The 2.22 gun powers, without a browser. npm run test:powers.
// Runs legendPowers.js with three.js in Node, in a small stand-in world: a flat
// field, a player, a few enemies, and walls only where a check puts them. Each
// check drives the power through the same calls the game makes and reads the
// result back from the world.
const fs=require('fs'),vm=require('node:vm'),path=require('path'),assert=require('node:assert/strict')
process.chdir(__dirname)
const src=n=>fs.readFileSync(path.join('src',n),'utf8').replace(/^\ufeff/,'')
const cut=(text,from,to)=>{const a=text.indexOf(from),b=to?text.indexOf(to,a):text.length;if(a<0||b<0)throw Error('Missing '+from);return text.slice(a,b)}
const failed=[],check=(name,fn)=>{try{fn();console.log('ok   '+name)}catch(e){failed.push(name);console.log('FAIL '+name+'  '+String(e.stack||e.message).slice(0,700))}}

const three='const T=(()=>{'+src('three.module.js').replace(/export \{ ([^\n]+?) \};/,(_,m)=>'return {'+m.replace(/(\w+) as (\w+)/g,'$2:$1')+'}')+'})();\n'
const world=`
const V=T.Vector3,PI=Math.PI,TAU=PI*2,{sin,cos,abs,hypot,max,min,sqrt}=Math
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t
const upAxis=new V(0,1,0),scene=new T.Group(),overlay=new T.Group(),glow=new T.Texture(),fireScreenHeight={value:540}
const std=(c,o={})=>new T.MeshStandardMaterial({color:c,...o}),flat=(c,o={})=>new T.MeshBasicMaterial({color:c,...o})
function mesh(p,g,m,x=0,y=0,z=0){const o=new T.Mesh(g,m);p.add(o);o.position.set(x,y,z);return o}
function group(p,x=0,y=0,z=0){const g=new T.Group();p.add(g);g.position.set(x,y,z);return g}
const camera=new T.PerspectiveCamera();camera.position.set(0,1.6,0)
const forward=()=>camera.getWorldDirection(new V())
let elapsed=0,zoom=0,weapon=2,unarmed=false,carrying=null,propIndex=0,ammo=10,reload=0,state='play',shoot=false,fireWait=0,yaw=0,shake=0
let basin=null,basinPeer=null,meleeFX=null,traversal=null,restingAt=null,rolling=false
const prefs={motion:1},noise=()=>{},tone=()=>{},powerSound=()=>{},lightBloom=()=>{},scorchBody=()=>{},dismember=()=>{},woundBear=()=>{}
const forestBears=[],fieldObjects=new Map(),bodyId=a=>'body/'+a.id,bodyCenter=o=>o.position.clone()
function trailVector(p){return Array.isArray(p)&&p.length===3&&p.every(n=>Number.isFinite(n)&&abs(n)<1e6)}
function actor(id,x,z,o={}){const root=new T.Group();root.position.set(x,0,z);const chest=new T.Object3D();chest.position.y=1.25;root.add(chest)
 const head=new T.Object3D();head.position.y=1.6;root.add(head);root.updateMatrixWorld(true)
 return Object.assign({id,root,chest,head,vel:new V(),hp:100,cool:0,generation:0,shadow:{visible:true},prop:null},o)}
const player=actor(0,0,0,{player:true,ambushModel:{}})
let actors=[player],villagers=[],hermits=[]
const everybody=()=>[...actors,...villagers,...hermits]
const bodyIndex=a=>actors.indexOf(a),bodyActor=i=>actors[i]
const eye=a=>a.root.position.clone().add(new V(0,a.player?1.56:1.35,0)),dist=(a,b)=>a.root.position.distanceTo(b.root.position)
const sent=[],powers=[],harmed=[],bursts=[],calls={resolve:[],attack:0,trace:0,marks:0}
const sendBasin=m=>sent.push(m)
// Walls: boxes on the ground, [x0,z0,x1,z1]. wallRay is the game's test for clear lines.
let walls=[]
function wallRay(p,d,limit){let near=limit;for(const [x0,z0,x1,z1] of walls){let t0=0,t1=limit
 for(const [o,dd,lo,hi] of [[p.x,d.x,x0,x1],[p.z,d.z,z0,z1]]){if(abs(dd)<1e-9){if(o<lo||o>hi){t0=1;t1=0}continue}let a=(lo-o)/dd,b=(hi-o)/dd;if(a>b)[a,b]=[b,a];t0=max(t0,a);t1=min(t1,b)}
 if(t0<=t1&&t0<near)near=t0}return near}
function surfaceShot(from,dir,limit){const d=wallRay(from,dir,limit);return d<limit?{distance:d,kind:'wood',n:new V(-Math.sign(dir.x)||0,0,-Math.sign(dir.z)||0).normalize()}:{distance:limit,kind:'earth',n:upAxis}}
const solidY=()=>0,leaveMark=()=>calls.marks++,trace=()=>calls.trace++
function moveActor(a,dt){dt*=LegendPowers.slowOf(a);a.root.position.addScaledVector(a.vel,dt);a.root.updateMatrixWorld(true)}
function damage(a,n,source){if(!(a.hp>0))return;a.hp=max(0,a.hp-n);a.lastHurt={n,source};if(source&&a.hp>=0&&!a.player)LegendPowers.struck(a,99,source)}
const residentHit=damage
function burstAt(p,side,id,o){bursts.push({p:p.clone(),side,...o})}
function resolveAttack(...args){calls.resolve.push(args);return resolveHook?resolveHook(...args):true}
let resolveHook=null
function attack(){calls.attack++}
const soldier=()=>{const a=actor(100+actors.length,0,0);actors.push(a);return a}
function place(a,x,z){a.root.position.set(x,0,z);a.root.visible=true;a.hp=100}
const dressPatrolProp=()=>{},animateActor=()=>{},remoteVariant=()=>{},proned=new Map(),applyProneBody=(a,f)=>proned.set(a,f)
const LegendKills={paint:()=>{},GHOST:3,FROST:4,MIRAGE:5}
const Arena={me:1,live:()=>!!basin?.pvp,foes:()=>Arena.list,list:[],others:()=>Arena.list.map(a=>a.who),teamOf:id=>id===1?0:1,locked:()=>false,
 harm:(a,n,g)=>harmed.push({a,n,g}),sendPower:m=>powers.push(m)}
// A small stand-in for the page, only so the power names can be shown.
const el=()=>({style:{},classList:{add(){},remove(){},toggle(){}},prepend(){},append(){},appendChild(){},hidden:true,textContent:''})
const document={createElement:el,head:{appendChild(){}}},$=()=>el()
`
const code=[three,world,
 cut(src('viewProps.js'),'const propNames=','function scopedIn'),
 'const gunPellets={5:[8,.034],6:[12,.07],12:[10,.05],26:[8,.04],44:[8,.06],47:[8,.05]};',
 src('legendPowers.js'),
 `;Object.assign(globalThis,{T,V,LP:LegendPowers,player,actors,actor,sent,powers,harmed,bursts,calls,proned,Arena,
  set:(k,v)=>{({elapsed:()=>elapsed=v,propIndex:()=>propIndex=v,shoot:()=>shoot=v,ammo:()=>ammo=v,basin:()=>basin=v,basinPeer:()=>basinPeer=v,walls:()=>walls=v,resolveHook:()=>resolveHook=v,yaw:()=>yaw=v,fireWait:()=>fireWait=v})[k]()},
  get:k=>({elapsed,ammo,shoot})[k]})`
].join('\n')
const ctx={console,Math,JSON,Object,Array,Set,Map,String,Number,Error,Symbol,Promise,Float32Array,Uint32Array,Uint16Array,Uint8Array,Int32Array,Int16Array,Int8Array,Uint8ClampedArray,Float64Array,ArrayBuffer,DataView,WeakMap,WeakSet,TextDecoder,self:{},window:{}}
vm.createContext(ctx)
vm.runInContext(code,ctx,{filename:'powers.js'})
const w=ctx,P=w.LP,{V}=w
let clock=0
const run=(s,dt=1/60)=>{for(let t=0;t<s-1e-9;t+=dt){clock+=dt;w.set('elapsed',clock);P.step(dt)}}
function fresh(){
 P.reset();w.actors.splice(1);w.sent.length=w.powers.length=w.harmed.length=w.bursts.length=w.calls.resolve.length=0;w.calls.attack=0
 w.set('walls',[]);w.set('basin',null);w.set('basinPeer',null);w.set('resolveHook',null);w.set('shoot',false);w.set('ammo',10);w.set('propIndex',0)
 w.player.root.position.set(0,0,0);w.player.hp=100;run(.02)
}
const enemy=(x,z)=>{const a=w.actor(w.actors.length,x,z);w.actors.push(a);return a}
const flat=v=>Math.hypot(v.x,v.z)

check('every new gun has a power line for the backpack',()=>{for(let i=36;i<50;i++)assert.ok(P.about(i).length>10,'gun '+i);assert.equal(P.about(3),'')})

check('Rivet Gun: pinned 1 s against a wall, 0.4 s in the open',()=>{
 fresh();const a=enemy(0,-6);w.set('walls',[[-2,-8,2,-7]])
 P.struck(a,36,w.player);assert.equal(P.slowOf(a),0);assert.equal(P.inspect().nails,1)
 run(.9);assert.equal(P.slowOf(a),0,'still pinned');run(.2);assert.equal(P.slowOf(a),1,'free after a second')
 fresh();const b=enemy(0,-6);P.struck(b,36,w.player);assert.equal(P.inspect().nails,0);run(.3);assert.equal(P.slowOf(b),0);run(.2);assert.equal(P.slowOf(b),1)
})
check('Flare Pistol: the flare lights up 8 s, the target burns 4 s for 64',()=>{
 fresh();const a=enemy(0,-10);P.stick(a.chest.getWorldPosition(new V()),a,37);assert.ok(P.inspect().flare>7.9)
 P.struck(a,37,w.player);assert.equal(P.inspect().burning,1)
 run(4.2);assert.equal(100-a.hp,64);assert.equal(P.inspect().burning,0);run(4);assert.equal(P.inspect().flare,0)
})
check('Brush Cutter: through thin walls, never through thick ones or the ground',()=>{
 fresh();const d=new V(0,0,-1),o=new V(0,1.5,0)
 w.set('walls',[[-2,-5.2,2,-5],[-2,-9.3,2,-9]]);let c=P.pierce(o,d,40,38);assert.ok(c.distance>=39.9,'two thin walls: '+c.distance)
 assert.ok(P.pierce(o,d,40,0).distance<5.01,'other guns stop')
 w.set('walls',[[-2,-6,2,-5]]);c=P.pierce(o,d,40,38);assert.ok(Math.abs(c.distance-5)<.01,'a metre of wall stops it: '+c.distance)
 w.set('walls',[[-2,-5.2,2,-5],[-2,-9.3,2,-9],[-2,-12.2,2,-12]]);c=P.pierce(o,d,40,38);assert.ok(Math.abs(c.distance-12)<.01,'only two: '+c.distance)
 assert.ok(P.through(38)&&P.through(41)&&P.through(47)&&!P.through(0))
})
check('Harpoon Rifle: drags the target in to about 2 m',()=>{
 fresh();const a=enemy(0,-15);P.struck(a,39,w.player);assert.equal(P.inspect().pulls,1);assert.equal(P.inspect().ropes,1)
 run(1);const d=flat(a.root.position);assert.ok(d>2&&d<2.8,'ended at '+d.toFixed(2));assert.equal(P.inspect().pulls,0)
})
check('Yellowjacket: bends toward an enemy near the aim, not one far off it',()=>{
 fresh();w.set('propIndex',40);const o=new V(0,1.6,0),a=enemy(Math.tan(.06)*20,-20)
 const d=P.aim(40,o,new V(0,0,-1));assert.ok(d.x>.03,'bent: '+d.x.toFixed(3))
 assert.deepEqual(P.aim(0,o,new V(0,0,-1)).toArray().join(),'0,0,-1')
 a.root.position.x=Math.tan(.3)*20;a.root.updateMatrixWorld(true);assert.deepEqual(P.aim(40,o,new V(0,0,-1)).toArray().join(),'0,0,-1')
 a.root.position.x=Math.tan(.06)*20;a.root.updateMatrixWorld(true);w.set('walls',[[-3,-12,3,-11]]);assert.deepEqual(P.aim(40,o,new V(0,0,-1)).toArray().join(),'0,0,-1','not through a wall')
})
check('Ricochet: bounces off a wall, three times at most',()=>{
 fresh();let n=0
 w.set('resolveHook',(m,from,dir,left,gun)=>{n++;P.after(from,dir,from.clone().addScaledVector(dir,2),true,{n:new V(0,0,1)},true,left-2,gun);return true})
 P.after(new V(0,1.5,0),new V(0,0,-1),new V(0,1.5,-5),true,{n:new V(0,0,1)},true,60,41)
 assert.equal(n,3);const r=w.calls.resolve[0];assert.ok(r[2].z>.99,'reflected back: '+r[2].z)
 fresh();P.after(new V(0,1.5,0),new V(0,0,-1),new V(0,1.5,-5),true,{n:new V(0,0,1)},false,60,41);assert.equal(w.calls.resolve.length,0,'no bounce off a body')
})
check('Ironwood: spins up while the trigger is held, down when let go',()=>{
 fresh();w.set('propIndex',42);assert.equal(P.pace(42),1);w.set('shoot',true);run(2.3);assert.ok(Math.abs(P.pace(42)-.4)<.01,'pace '+P.pace(42))
 assert.equal(P.pace(0),1);w.set('shoot',false);run(1);assert.equal(P.pace(42),1)
})
check('Mirage: a reload leaves a copy for 5 s that enemies shoot at instead',()=>{
 fresh();const a=enemy(0,-20);w.set('propIndex',0);P.reloaded();assert.equal(P.inspect().decoys,0,'only the Mirage')
 w.set('propIndex',43);P.reloaded();assert.equal(P.inspect().decoys,1);assert.ok(P.lure(a,w.player)?.decoy);assert.equal(P.lure(a,a),null)
 P.reloaded();assert.equal(P.inspect().decoys,1,'one at a time')
 run(5.1);assert.equal(P.inspect().decoys,0);assert.equal(P.lure(a,w.player),null)
})
check('Tidecaller: knocks over enemies in front, not behind or behind a wall',()=>{
 fresh();const a=enemy(0,-6),b=enemy(0,6),c=enemy(4,-6);w.set('walls',[[1.5,-4,3.5,-3.5]])
 P.wave(new V(0,1.5,0),new V(0,0,-1));assert.equal(P.inspect().knocked,1);assert.equal(P.slowOf(a),0)
 run(.4);assert.ok(flat(a.root.position)>7,'pushed back');assert.ok(w.proned.get(a)>.9,'lying down');run(1);assert.equal(P.inspect().knocked,0);assert.equal(P.slowOf(a),1)
 assert.equal(flat(b.root.position),6);assert.equal(c.root.position.z,-6)
})
check('Lantern: a hit enemy glows for 6 s',()=>{
 fresh();const a=enemy(0,-10);P.struck(a,45,w.player);assert.equal(P.inspect().lit,1);run(5.8);assert.equal(P.inspect().lit,1);run(.3);assert.equal(P.inspect().lit,0)
})
check('Bramble: a missed round grows thorns that hurt enemies in them for 7 s',()=>{
 fresh();const a=enemy(0,-8),far=enemy(5,-8)
 P.after(new V(0,1.5,0),new V(0,-.2,-1).normalize(),new V(.3,0,-8),false,{n:new V(0,1,0)},true,10,46);assert.equal(P.inspect().thorns,1)
 P.after(new V(0,1.5,0),new V(0,-.2,-1).normalize(),new V(.5,0,-8),false,{n:new V(0,1,0)},true,10,46);assert.equal(P.inspect().thorns,1,'merged')
 run(2.05);assert.equal(100-a.hp,36);assert.equal(far.hp,100);run(5.2);assert.equal(P.inspect().thorns,0)
 fresh();P.after(new V(0,1.5,0),new V(0,0,-1),new V(0,1.5,-8),true,{n:new V(0,0,1)},false,10,46);assert.equal(P.inspect().thorns,0,'not from a hit')
})
check('Hydra: a pellet that hits splits into three, and pieces do not split again',()=>{
 fresh();w.set('resolveHook',(m,from,dir,left,gun)=>{P.after(from,dir,from.clone().addScaledVector(dir,2),true,{n:new V(0,1,0)},false,left,gun);return true})
 P.after(new V(0,1.5,0),new V(0,0,-1),new V(0,1.5,-6),true,{n:new V(0,0,1)},false,30,47)
 assert.equal(w.calls.resolve.length,3);for(const r of w.calls.resolve){assert.equal(r[4],47);assert.equal(r[3],7);assert.ok(r[2].z<-.9)}
 fresh();P.after(new V(0,1.5,0),new V(0,0,-1),new V(0,1.5,-6),true,{n:new V(0,0,1)},true,30,47)
 assert.equal(w.calls.resolve.length,3);for(const r of w.calls.resolve){assert.ok(r[2].z>.9,'off a wall they come back out');assert.ok(r[1].z>-6,'from the near side')}
})
check('Storm Crown: lightning on the spot and jumps to four more enemies',()=>{
 fresh();const near=enemy(0,-20),list=[enemy(4,-22),enemy(10,-22),enemy(16,-22),enemy(22,-22),enemy(28,-22)],far=enemy(60,-20)
 P.stick(new V(0,0,-20),near,48);run(.05)
 assert.equal(100-near.hp,80);assert.equal(list.map(a=>100-a.hp).join(),'70,55,40,30,0');assert.equal(far.hp,100)
})
check('Starfall: charges for a second, fires on release, the meteor lands a second later',()=>{
 fresh();w.set('propIndex',49);assert.equal(P.charging(49),true);assert.equal(P.charging(0),false)
 w.set('shoot',true);run(.5);w.set('shoot',false);run(.05);assert.equal(w.calls.attack,0,'let go early: nothing')
 w.set('shoot',true);run(1.05);assert.ok(P.inspect().charge>=1);w.set('shoot',false);run(.02);assert.equal(w.calls.attack,1)
 P.stick(new V(5,0,-30),null,49);assert.equal(P.inspect().meteors,1);run(.8);assert.equal(w.bursts.length,0);run(.2)
 assert.equal(w.bursts.length,1);assert.equal(w.bursts[0].power,240);assert.equal(w.bursts[0].safe,true)
})
check('co-op: the guest asks, the host decides the damage and tells the guest',()=>{
 fresh();const peer=w.actor(90,0,1,{partner:true});w.set('basinPeer',peer);w.set('basin',{duo:true,host:true})
 const a=enemy(0,-5)
 P.message({t:'wave',p:[0,1.5,1],d:[0,0,-1]});assert.equal(P.inspect().knocked,1);assert.ok(w.sent.some(m=>m.t==='knock'&&m.i===w.actors.indexOf(a)))
 const b=enemy(0,-30);P.message({t:'crown',p:[0,0,-30]});run(.05);assert.equal(100-b.hp,80);assert.ok(w.sent.some(m=>m.t==='arc'))
 P.message({t:'meteor',p:[0,0,-40]});run(1);assert.equal(w.bursts.at(-1).side,2)
 P.struck(a,45,peer);assert.ok(w.sent.some(m=>m.t==='lit'));P.struck(enemy(0,-12),39,peer);assert.ok(w.sent.some(m=>m.t==='hook'&&m.s===2))
 // The guest only draws.
 fresh();w.set('basinPeer',w.actor(90,0,1,{partner:true}));w.set('basin',{duo:true,guest:true});const g=enemy(0,-5)
 P.message({t:'knock',i:w.actors.indexOf(g),d:[0,0,-1]});run(.3);assert.equal(g.root.position.z,-5,'the host moves them');assert.ok(w.proned.get(g)>.5)
 w.set('propIndex',49);P.stick(new V(0,0,-30),null,49);run(1);assert.equal(w.bursts.length,0,'no damage on the guest');assert.ok(w.sent.some(m=>m.t==='meteor'))
})
check('PvP: hits pin and pull on the hit player, waves knock, Lantern tells the team',()=>{
 fresh();w.set('basin',{pvp:true});const rival=w.actor(50,0,-10,{rival:true});rival.who={id:2,team:1,avatar:rival};w.Arena.list=[rival]
 P.wounded(36,rival);assert.equal(P.slowOf(w.player),0);run(.6);assert.equal(P.slowOf(w.player),1)
 P.wounded(39,rival);run(1);assert.ok(Math.abs(flat(w.player.root.position.clone().sub(rival.root.position))-3)<.6,'pulled to 3 m')
 fresh();w.set('basin',{pvp:true});w.Arena.list=[rival];P.duelHit(rival,45);assert.ok(w.powers.some(m=>m.k==='lit'&&m.to===2))
 P.wave(new V(0,1.5,0),new V(0,0,-1));assert.equal(w.powers.find(m=>m.k==='wave').to.join(),'2');assert.equal(P.inspect().knocked,0,'the rival moves on their own machine')
 w.player.root.position.set(0,0,-4);P.arena(rival.who,{t:'power',k:'wave',p:[0,1.5,-1],d:[0,0,-1],to:[1]});assert.equal(P.stunned(),true);run(.9);assert.equal(P.stunned(),false)
 P.stick(new V(0,0,-10),rival,48);run(.05);assert.ok(w.harmed.some(h=>h.g===48&&h.a===rival))
})
check('reset clears every power',()=>{
 fresh();const a=enemy(0,-6);P.struck(a,45,w.player);P.struck(a,39,w.player);w.set('propIndex',43);P.reloaded();P.stick(new V(0,0,-10),null,37)
 P.reset();const s=P.inspect();for(const k of ['holds','pulls','knocked','lit','thorns','meteors','decoys','nails','ropes','burning'])assert.equal(s[k],0,k);assert.equal(s.flare,0)
})

console.log(failed.length?'FAILED: '+failed.join(', '):'power checks passed')
process.exitCode=failed.length?1:0
