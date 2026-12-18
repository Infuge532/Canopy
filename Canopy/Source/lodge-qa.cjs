// The scattered lodges: every one can be entered and searched, every cellar can
// be reached and left again, floors stop sight and shots, people and contents.
// node build.cjs --out=Checks/Lodge.html --qa && node lodge-qa.cjs
const assert=require('node:assert/strict'),failed=[]
const check=(name,fn)=>{try{fn();console.log('ok   '+name)}catch(e){failed.push(name);console.log('FAIL '+name+'  '+String(e.message).slice(0,700))}}
require('./camp-harness.cjs')('Checks/Lodge.html',async({q,start,errors})=>{
 await start()
 const j=async s=>JSON.parse(await q(`JSON.stringify(${s})`))
 await q(`window.lq={
  clear(){for(const a of actors.slice(1)){a.hp=0;a.fall=null;a.root.visible=false}},
  go(x,z,y){place(player,x,z);if(y!==undefined)player.root.position.y=y;LodgeLand.look(player.root.position);player.vel.set(0,0,0);jump=up=0;keys.clear()},
  load(c){lq.go(c.entry.x,c.entry.z);for(let k=0;k<30;k++){lastCell='';kq.live(()=>openForest());if(regions.has(Math.floor(c.x/26)+','+Math.floor(c.z/26))&&k>12)break}},
  // Flood the floors with the player's own collision test. Feet height is part of the state.
  flood(c,from){
   const S=.2,key=(x,y,z)=>Math.round((x-c.x)/S)+','+Math.round((z-c.z)/S)+','+Math.round(y/.9),seen=new Map(),list=[[from.x,from.y??stairY(from.x,from.z),from.z,null]]
   for(let i=0;i<list.length&&i<30000;i++){const [x,y,z]=list[i]
    for(const [a,b] of [[S,0],[-S,0],[0,S],[0,-S]]){const X=x+a,Z=z+b;if(hypot(X-c.x,Z-c.z)>13)continue
     const Y=stairY(X,Z,y);if(abs(Y-y)>.42)continue;const k=key(X,Y,Z);if(seen.has(k))continue
     const [u,v]=wallSlide(X,Y,Z,.235,1.59);if(abs(u-X)+abs(v-Z)>.02)continue
     if(Y>c.fl-.6&&solids.some(o=>hypot(o.x-X,o.z-Z)<o.r+.235&&o.top>Y+.24&&o.bottom<Y+1.59))continue
     seen.set(k,1);list.push([X,Y,Z,i])}}
   return list},
  near(list,p,y,r=1.25){let b=-1,d=r;list.forEach((q,i)=>{const e=hypot(q[0]-p.x,q[2]-p.z);if(e<d&&abs(q[1]-y)<.5){d=e;b=i}});return b},
  path(list,i){const o=[];while(i!==null&&i>=0){o.push(list[i]);i=list[i][3]}return o.reverse()},
  // Actually walk it, through the movement code.
  walk(p){lq.go(p[0][0],p[0][2],p[0][1]);const a=player,P=a.root.position;for(const [x,y,z] of p){for(let n=0;n<12;n++){const dx=x-P.x,dz=z-P.z,d=hypot(dx,dz);if(d<.05)break;LodgeLand.look(P);a.vel.set(dx/d*3,0,dz/d*3);moveActor(a,min(1/60,d/3))}}
   const e=p.at(-1);return [hypot(P.x-e[0],P.z-e[2]),P.y-e[1]].map(v=>+v.toFixed(2))}
 };0`)
 const basic=await j("{n:lodgeSites.length,cellars:lodgeCellars.length,gear:gear.length,tags:new Set(destinations.map(d=>d.tag)).size===destinations.length,low:Math.min(...lodgeCellars.map(c=>c.fl-2.9)),gap:Math.min(...lodgeSites.map(a=>Math.min(...lodgeSites.filter(b=>b!==a).map(b=>hypot(a.x-b.x,a.z-b.z))))),wet:lodgeSites.filter(c=>c.h<.6).length,faces:new Set(lodgeSites.map(c=>Math.round(c.a*4))).size}")
 console.log(JSON.stringify(basic))
 check('44 lodges, 11 cellars above the water line, supply count unchanged for saves',()=>{assert.equal(basic.n,44);assert.equal(basic.cellars,11);assert.equal(basic.gear,204);assert.ok(basic.tags&&basic.low>.2&&basic.wet===0&&basic.faces>14,JSON.stringify(basic))})
 const bad=[],down=[]
 for(let n=0;n<44;n++){
  const r=await j(`(()=>{const c=lodgeSites[${n}];lq.load(c);lq.clear();const f=lq.flood(c,c.entry),out={n:c.name,form:c.form,cells:f.length}
   const ok=(p,y,r)=>lq.near(f,p,y,r)>=0
   out.loot=ok(c.loot,c.fl,1.5);out.item=ok({x:c.item?.g.position.x??c.loot.x,z:c.item?.g.position.z??c.loot.z},c.fl,1.6);out.posts=c.posts.map(p=>ok(p,c.fl,.35));out.out=c.outposts.map(p=>ok(p,stairY(p.x,p.z),.5))
   const i=lq.near(f,c.posts[0],c.fl,.35);out.walk=i>=0?lq.walk(lq.path(f,i)):null
   out.buried=c.form==='ruin'?0:f.filter(q=>lodgeInside(c,q[0],q[2],-.4)&&skinY(q[0],q[2])>c.fl+.02&&q[1]>c.fl-.1).length
   if(c.cellar){const q=c.cellar,y=c.fl-2.9
    Lodges.setHatch(c,0,0);out.shut=f.every(p=>!LodgeLand.hollow(p[0],p[1]+.1,p[2]));Lodges.setHatch(c,1,1);const g=lq.flood(c,c.entry);out.down=q.loot.map(p=>lq.near(g,p,y,1.5)>=0);out.guards=q.posts.map(p=>lq.near(g,p,y,.35)>=0)
    const k=lq.near(g,q.loot.at(-1),y,1.5);if(k>=0){const p=lq.path(g,k);out.walkDown=lq.walk(p);out.under=LodgeLand.under(player.root.position)===c;out.walkUp=lq.walk(p.slice().reverse())}
    // Earth has to cover the part that reaches out from under the house.
    let cover=9;if(q.vault)for(let u=3;u<=9;u+=.5)for(let w=-1.7;w<=2.6;w+=.5){const p=lodgeWorld(c,u,w);if(!lodgeInside(c,p.x,p.z,.5))cover=min(cover,skinY(p.x,p.z)-(c.fl-.58))}out.cover=+cover.toFixed(2)
    const A=at=>new V(at.x,at.y,at.z),a=lodgeWorld(c,0,.9),o=new V(a.x,c.fl+1.6,a.z),b=new V(a.x,y+1.2,a.z),d=b.clone().sub(o),L=d.length();d.normalize()
    out.sight=[+(obstacle(o,d,L)/L).toFixed(2),+(obstacle(b,d.clone().negate(),L)/L).toFixed(2)]
    const s=lodgeWorld(c,-2,(q.z0+q.z1)/2),t=lodgeWorld(c,.9,(q.z0+q.z1)/2),so=new V(s.x,c.fl+1.3,s.z),se=new V(t.x,y+1.1,t.z),sd=se.clone().sub(so),sl=sd.length();sd.normalize();out.stairSight=+(obstacle(so,sd,sl)/sl).toFixed(2)
    Lodges.setHatch(c,0,0)}
   return out})()`)
  const wrong=[];if(!r.loot)wrong.push('crate');if(!r.item)wrong.push('item');if(r.posts.includes(false))wrong.push('posts '+r.posts);if(!r.out.includes(true))wrong.push('outposts');if(!r.walk||r.walk[0]>.1||Math.abs(r.walk[1])>.1)wrong.push('walk '+r.walk);if(r.buried)wrong.push('earth through the floor '+r.buried)
  if(r.down){if(!r.shut)wrong.push('hatch leaks');if(r.down.includes(false))wrong.push('cellar crates '+r.down);if(r.guards.includes(false))wrong.push('guards '+r.guards);if(!r.walkDown||r.walkDown[0]>.1||!r.under)wrong.push('down '+r.walkDown);if(!r.walkUp||r.walkUp[0]>.1||Math.abs(r.walkUp[1])>.1)wrong.push('up '+r.walkUp);if(r.cover<.02)wrong.push('cover '+r.cover);if(r.sight.some(v=>v>.97))wrong.push('sight '+r.sight);if(r.stairSight<.95)wrong.push('stairs '+r.stairSight);down.push(r.n)}
  if(wrong.length)bad.push(r.n+' ('+r.form+'): '+wrong.join(', '))
 }
 check('all 44 can be entered and searched, all 11 cellars reached and left',()=>assert.deepEqual(bad,[]))

 // ---- by hand, with the E key, in one of each cover
 const E="kq.live(()=>inputAction(bindings.KeyE,true));kq.live(()=>inputAction(bindings.KeyE,false))"
 for(const n of [1,2,3]){
  const r=await j(`(()=>{const c=lodgeSites[${n}],q=c.cellar;lq.load(c);lq.clear();const p=lodgeWorld(c,-.85,q.z1+.95);lq.go(p.x,p.z);yaw=c.a;pitch=-.75;kq.step(3);const log=[$('pickName').textContent];${E};kq.step(80);log.push($('toast').textContent);yaw=c.a;pitch=-.75;kq.step(3);log.push($('pickName').textContent);${E};kq.step(90);log.push(q.open);return log})()`)
  console.log(r.join(' | '));check('hatch '+n+' opens in two presses',()=>{assert.match(r[0],/rug|bed|crates/i);assert.match(r[1],/trapdoor/i);assert.match(r[2],/trapdoor/i);assert.equal(r[3],true)})
 }
 // ---- cellar crates
 const loot=[]
 for(const n of [0,1,2,3,4,5,6,8])loot.push(await j(`(()=>{const c=lodgeSites[${n}];lq.load(c);lq.clear();Lodges.setHatch(c,1,1);const k=Crates.all.get('L${n}b'),y=c.fl-2.9;const got=[k.state];lq.go(k.x+1.4*sin(k.a),k.z+1.4*cos(k.a),y);yaw=k.a;pitch=-.4;kq.step(2);Crates.breakLock(k,true);kq.step(4);yaw=k.a;pitch=-.45;kq.step(2);got.push($('pickName').textContent);${E};let i=0;while(Crates.busy&&i++<400)kq.step(1);got.push(k.state,k.got?.title,[k.got?.gun,k.got?.part,...(k.got?.items||[]).map(v=>v[0])].flat().filter(v=>v!==undefined).join('+'),+(player.root.position.y-y).toFixed(2));Lodges.setHatch(c,0,0);return got})()`))
 for(const l of loot)console.log('  '+l.join(' | '))
 check('strongboxes below are locked, open, and hold something rare',()=>{for(const l of loot){assert.equal(l[0],'locked');assert.equal(l[2],'empty');assert.ok(l[4].length>0);assert.ok(Math.abs(l[5])<.05)}})
 const worth=await j("[stock.ruby,stock.mask,Economy.price(0,'mask','sell'),Economy.price(1,'ruby','sell')]");console.log('ruby, mask, prices',worth.join());check('new rare things can be sold',()=>assert.ok(worth[1]>0&&worth[2]>=300&&worth[3]>=140))

 // ---- people
 await q('Lodges.reset();patrols=activePatrols=true;0')
 const crew=[]
 for(const n of [0,1,3])crew.push(await j(`(()=>{const c=lodgeSites[${n}];lq.clear();Lodges.deal.crew[${n}]=2;Lodges.deal.under[${n}]=c.cellar.vault?2:1;Lodges.deal.dead={};lq.load(c);const p=lodgeWorld(c,0,50);prefs.immortal=true;lq.go(p.x,p.z);player.root.position.y=stairY(p.x,p.z);for(let i=0;i<6;i++){Lodges.step(.35)};state='play';for(let i=0;i<9;i++)Lodges.step(.35);state='paused';
   const g=(c.crew||[]).map(a=>[a.lodgeKey,+(a.root.position.y-c.fl).toFixed(2),!!a.scarf?.visible]);return g})()`))
 console.log('crews',JSON.stringify(crew))
 check('squatters stand on the floor, guards in the cellar, all in scarves',()=>{for(const c of crew){assert.equal(c.filter(a=>a[0][0]==='u').length,2);assert.ok(c.some(a=>a[0][0]==='d'));for(const a of c)assert.ok((a[0][0]==='d'?Math.abs(a[1]+2.9)<.1:a[0]==='u0'?Math.abs(a[1])<.1:true)&&a[2],JSON.stringify(a))}})
 const fight=await j(`(()=>{const c=lodgeSites[1];lq.clear();Lodges.deal.crew[1]=0;Lodges.deal.under[1]=1;Lodges.deal.dead={};const far=lodgeWorld(c,0,50);lq.go(far.x,far.z);state='play';for(let i=0;i<9;i++)Lodges.step(.35);state='paused';const a=c.crew.find(a=>a.lodgeKey==='d0');if(!a)return 'none';for(const b of actors.slice(1))if(b!==a)b.hp=0
  const out={};const g=a.root.position.clone();lq.load(c);place(player,g.x,g.z);LodgeLand.look(player.root.position);out.above=+(player.root.position.y-c.fl).toFixed(2);a.target=null;a.think=0
  out.seenThrough=fieldHealth.screen(eye(a),eye(player))<1;const dir=a.chest.getWorldPosition(new V()).sub(camera.position.copy(player.root.position).add(new V(.3,1.6,0)));const hp=a.hp;resolveAttack(false,camera.position.clone(),dir.normalize(),40,0);out.through=a.hp<hp
  const p=lodgeWorld(c,2.2,0);Lodges.setHatch(c,1,1);lq.go(p.x,p.z,c.fl-2.9);a.root.position.copy(g);kq.step(3);for(let i=0;i<150;i++){kq.step(1);if(a.target)break}out.noticed=a.target===player
  const cp=camera.position.clone(),t=a.chest.getWorldPosition(new V()).sub(cp).normalize(),h2=a.hp;resolveAttack(false,cp,t,40,0);out.hit=a.hp<h2;damage(a,500,player,a.root.position.clone());for(let i=0;i<200;i++)kq.step(1)
  const b=[...fieldObjects.values()].filter(o=>o.type==='body').map(o=>+(o.position.y-c.fl).toFixed(1));out.hp=a.hp;out.body=b.length?b.at(-1):a.fall?+(a.fall.nodes.Hips.p.y-c.fl).toFixed(1):null;return out})()`)
 console.log('cellar fight',JSON.stringify(fight))
 check('floors stop sight and shots; below, they see you, can be hit and fall where they stood',()=>{assert.equal(fight.seenThrough,false);assert.equal(fight.through,false);assert.equal(fight.noticed,true);assert.equal(fight.hit,true);assert.equal(fight.hp,0);assert.ok(fight.body<-2.2,'body at '+fight.body)})
 const talk=await j(`(()=>{Lodges.reset();const out=[];for(const h of Lodges.folk){lq.load(h.c);lq.clear();const r=h.r,a=h.p.a,x=h.p.x+1.3*sin(a+PI),z=h.p.z+1.3*cos(a+PI);lq.go(x,z);kq.step(2);const t=r.root.position.clone().add(new V(0,1.3,0)).sub(camera.position);yaw=Math.atan2(-t.x,-t.z);pitch=Math.atan2(t.y,hypot(t.x,t.z));kq.step(3);const row=[h.who,$('pickName').textContent,r.root.visible];const was=Object.values(stock).reduce((a,b)=>a+b,0)+dressings;for(let i=0;i<3;i++){Lodges.folk.length;kq.step(3);${E};kq.step(20)}row.push(Object.values(stock).reduce((a,b)=>a+b,0)+dressings-was,$('toast').textContent);out.push(row)}out.push(fieldMarks.flatMap(f=>f()).filter(p=>p.glyph==='?').length);return out})()`)
 for(const t of talk)console.log('  '+[].concat(t).join(' | '))
 check('four people talk, give something and mark a cellar each',()=>{assert.equal(talk[4],4);for(const t of talk.slice(0,4)){assert.match(t[1],/^Talk to/);assert.equal(t[2],true);assert.equal(t[3],1);assert.match(t[4],/cellar under/)}})
 const shot=await j(`(()=>{const h=Lodges.folk[0],r=h.r;residentHit(r,200,player,r.root.position.clone().add(new V(0,1.2,0)),{part:0});for(let i=0;i<260;i++)kq.step(1);return [r.hp,h.gone,villagers.every(v=>v.hp>0)]})()`)
 check('a hermit can die, and no villager is touched',()=>assert.deepEqual(shot,[0,true,true]))

 // ---- runs differ, saves hold
 const deals=await j(`(()=>{const o=[];for(let i=0;i<3;i++){Lodges.reset();o.push([Lodges.deal.kinds.join(),Object.keys(Lodges.deal.crew).join()])}return o})()`)
 check('contents and squatters are dealt again every run',()=>{assert.equal(new Set(deals.map(d=>d[0])).size,3);assert.equal(new Set(deals.map(d=>d[1])).size,3)})
 const save=await j(`(()=>{Lodges.setHatch(lodgeSites[6],1,1);const k=Crates.all.get('L6b');Crates.breakLock(k,true);Crates.drained(k);Lodges.deal.dead[6]=['d0'];const d=JSON.parse(JSON.stringify(saveWorldExtras())),kinds=Lodges.deal.kinds.join();Lodges.reset();const mid=[lodgeSites[6].cellar.open,Crates.all.get('L6b').state];restoreWorldExtras(d);return [mid,lodgeSites[6].cellar.open,Crates.all.get('L6b').state,Lodges.deal.kinds.join()===kinds,Lodges.deal.dead[6]]})()`)
 check('a save brings back hatches, crates, contents and the dead',()=>assert.deepEqual(save,[[false,'locked'],true,'empty',true,['d0']]))
 check('no page errors',()=>assert.deepEqual(errors,[]))
},{w:640,h:360}).then(()=>{console.log(failed.length?'FAILED '+failed.length:'ALL PASS');process.exit(failed.length?1:0)}).catch(e=>{console.error(e);process.exit(1)})
