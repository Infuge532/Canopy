// Bots against bots on one of the big maps, much faster than real time: the real
// walls, floors and brain, with only the room and the drawing left out.
//  node bots-sim.cjs <qa build> <meridian|drydock> [matches|dump] [score|duel] [level] [ab]
// `ab` sends a side that knows the map against one that does not, ends swapped
// every match. Prints wins, floors, ground covered, standing about and contact.
const [,,file,map,matches='8',mode='score',level='2',ab]=process.argv
const inPage=(map,matches,mode,level,ab)=>`(()=>{
 const M=GM,T=Bots._t,H=s=>({x:M.X,y:GY,z:M.Z+M.END*s}),duel=${mode==='duel'},out={wins:[0,0],kills:[0,0],by:{},stood:0,alive:0,stuck:0,gap:[],areas:{},modes:{},far:0,split:0,splitN:0,len:[],zone:0,draws:0,cells:0,cost:[0,0,0,0],how:[{},{}],blind:[0,0],posts:{},spend:[{},{}]}
 const visited=new Set(),Z=M.zone,zy=M.floorAt(Z.u,Z.w,Z.h),zone={x:M.X+Z.u,z:M.Z+Z.w,y:zy,r:Z.r},dt=1/30
 let now=1e6
 for(let g=0;g<${matches};g++){
  // side 0 knows the map when comparing; it starts at each end in turn.
  const flip=g%2?-1:1,home=[H(-1*flip),H(1*flip)],bots=[0,1,2,3].map(i=>{const b=T.make({id:i+1,name:'b'+i,team:i%2},${level});if(${!!ab}&&i%2)b.know=false;b.map='${map}';T.arm(b,T.loadout(b.style,'${map}'));b.due=0;return b})
  const kit=duel?T.loadout('rifle','${map}').slice(0,2):null
  const score=[0,0],start=now;let last=now
  const spawn=(b,first)=>{const end=(b.team?1:-1)*flip,foes=bots.filter(o=>o.team!==b.team&&o.alive);const away=e=>{const l=M.spawns(e);return min(99,...foes.map(o=>min(...l.map(p=>hypot(p.x-o.x,p.z-o.z)))))}
    let e=end;if(!first&&away(end)<12&&away(-end)>away(end))e=-end
    const l=M.spawns(e),p=first?l[bots.filter(o=>o.team===b.team).indexOf(b)]:l[Math.floor(Math.random()*l.length)];T.spawnAt(b,p.x,p.z,p.yaw??(p.z>M.Z?0:PI),now);T.arm(b,kit||b.kit)}
  for(const b of bots)spawn(b,true)
  const limit=duel?58:150
  for(;now-start<limit*1000;){
   now+=1000*dt
   const age=(now-start)/1000,zoneOn=duel&&age>40
   const agents=bots.map(b=>({id:b.id,team:b.team,alive:b.alive&&b.hp>0,x:b.x,y:b.y,z:b.z,vx:b.vx,vz:b.vz,low:b.low,life:b.life,reload:b.reload>0,bot:b}))
   const ctx={now,agents,duel,rooted:false,noFire:false,zone:zoneOn?zone:null,zoneAt:zone,center:zone,home,roundAge:duel?age:99,emit:(s,m)=>{
     if(m.t==='shot'){for(const o of bots)if(o.alive&&o.team!==s.team)T.heard(o,agents.find(a=>a.id===s.id),now);return}
     if(m.t!=='hit')return;const v=bots.find(o=>o.id===m.to);if(!v?.alive||v.life!==m.life)return
     if(now-last>0){out.gap.push((now-last)/1000)}last=now
     if(now-v.bornAt<1500&&v.shotAt<v.bornAt)return
     if(T.hurt(v,m.n,agents.find(a=>a.id===s.id),{now})){const say=(o,k)=>{const t=out.how[s.team===0?(o===s?0:1):(o===s?1:0)];const n=k+(o.lastMode||o.mode);t[n]=(t[n]||0)+1};say(s,'K ');say(v,'D ');if(!v.visible.length)out.blind[v.team]++;for(const [o,i] of [[s,0],[v,1]])if(o.team===0&&o.post){const e=out.posts[o.post.o.name]??=[0,0,0];e[i]++}v.alive=false;v.hp=0;v.due=duel?Infinity:now+3000;T.died(v,agents.find(a=>a.id===s.id),now);score[s.team]++;out.kills[s.team]++}}}
   for(const b of bots){if(!b.alive){if(now>=b.due)spawn(b);continue}
    const x=b.x,z=b.z;if(!b.visible.length)b.lastMode=b.mode;{const t0=performance.now();T.tick(b,ctx,dt);const t1=performance.now()-t0,c=out.cost;c[0]=max(c[0],t1);c[1]+=t1;c[2]++;if(t1>8)c[3]++}{const q=out.spend[b.team];q[b.mode]=(q[b.mode]||0)+dt}if(b.team===0&&b.mode==='post'&&b.post){(out.posts[b.post.o.name]??=[0,0,0])[2]+=dt};out.alive+=dt
    if(hypot(b.x-x,b.z-z)<.01)out.stood+=dt;if(b.stuck>.35)out.stuck+=dt
    const h=b.y-GY,f=h>2.2?'high':h<-.5?'low':'ground';out.by[f]=(out.by[f]||0)+dt;out.modes[b.mode]=(out.modes[b.mode]||0)+dt
    visited.add(T.cell(b.x,b.z,b.y));const a=T.areaAt?.(b.x,b.y,b.z);if(a)out.areas[a]=(out.areas[a]||0)+dt}
   for(const b of bots)if(b.alive)T.share?.(b,ctx,bots)
   for(const t of [0,1]){const [p,q]=bots.filter(b=>b.team===t&&b.alive);if(p&&q){out.splitN++;if(hypot(p.x-q.x,p.z-q.z)<3.5)out.split++}}
   if(duel){const up=[0,1].map(t=>bots.some(b=>b.team===t&&b.alive));if(!up[0]||!up[1])break
    if(zoneOn){const inn=[0,1].map(t=>bots.some(b=>b.team===t&&b.alive&&hypot(b.x-zone.x,b.z-zone.z)<=zone.r&&abs(b.y-zone.y)<1.3));bots.hold??=[0,0];for(const t of [0,1]){if(inn[t]&&!inn[1-t])bots.hold[t]+=dt;else if(!(inn[0]&&inn[1]))bots.hold[t]=0;if(bots.hold[t]>=3){bots.held=t}}if(bots.held!==undefined)break}
   }else if(max(...score)>=20)break
  }
  out.len.push((now-start)/1000)
  let w;if(duel){const up=[0,1].map(t=>bots.some(b=>b.team===t&&b.alive));w=bots.held!==undefined?(out.zone++,bots.held):up[0]&&!up[1]?0:up[1]&&!up[0]?1:-1}else w=score[0]===score[1]?-1:score[0]>score[1]?0:1
  if(w<0)out.draws++;else out.wins[w]++
  now+=5000
 }
 const pc=o=>Object.fromEntries(Object.entries(o).sort((a,b)=>b[1]-a[1]).map(([k,v])=>[k,+(100*v/out.alive).toFixed(1)]))
 const gap=out.gap.sort((a,b)=>a-b);let ok=0;const g=T.grid;for(let k=0;k<g.n;k++)ok+=g.ok[k]
 return {wins:out.wins,draws:out.draws,kills:out.kills,zoneWins:out.zone,meanLength:+(out.len.reduce((a,b)=>a+b,0)/out.len.length).toFixed(1),floors:pc(out.by),stood:+(100*out.stood/out.alive).toFixed(1),stuck:+(100*out.stuck/out.alive).toFixed(2),bunched:+(100*out.split/max(1,out.splitN)).toFixed(1),ground:+(100*visited.size/ok).toFixed(1),areas:pc(out.areas),modes:pc(out.modes),raw:{cost:out.cost,how:out.how,blind:out.blind,posts:out.posts,spend:out.spend}}
})()`
const setup=map=>`(()=>{window.GM=DuelMaps.get('${map}');window.GY=DUEL_LOTS.find(l=>l.id==='${map}').y;const M=GM,area={x0:M.X-M.EDGE[0],x1:M.X+M.EDGE[0],z0:M.Z-M.EDGE[1],z1:M.Z+M.EDGE[1],step:.5,inside:(x,z,p=0)=>abs(x-M.X)<=M.EDGE[0]+p&&abs(z-M.Z)<=M.EDGE[1]+p}
 const near=(x,z,r)=>x+r>area.x0-1&&x-r<area.x1+1&&z+r>area.z0-1&&z-r<area.z1+1
 Bots._t.use({area:()=>area,floor:(x,z,f)=>stairY(x,z,f),bound:(x,z)=>[clamp(x,area.x0+.3,area.x1-.3),clamp(z,area.z0+.3,area.z1-.3)],power:(g,p,d)=>Arena.power(g,p,d),walls:compound.filter(o=>near(o.x,o.z,o.w+o.d)),solids:solids.filter(o=>near(o.x,o.z,o.r)&&o.top-o.bottom>.3),wet:null,levels:M.levelsAt?(x,z)=>M.levelsAt(x-M.X,z-M.Z):null,map:'${map}',X:M.X,Z:M.Z,Y:GY,bullet:(p,d,l)=>surfaceShot(new V(p.x,p.y,p.z),new V(d.x,d.y,d.z),l).distance});Bots._t.build();return 0})()`
async function openMap(file,map){
 const {openArena}=require('./arena-harness.cjs'),o=await openArena({file,names:['Juniper'],width:640,height:400}),c=o.all[0]
 await c.q("startBasin('solo');0");await c.until("state==='play'&&player.hp>0",20000)
 await c.q(`Skydive.reset?.();actors.slice(1).forEach(a=>{a.hp=0;a.root.visible=false});prefs.immortal=true;prefs.cap=5;DuelMaps.build('${map}');place(player,DuelMaps.get('${map}').X,DuelMaps.get('${map}').Z);state='map';0`)
 await c.q(setup(map));return {...o,c}
}
// The map's walls, spawns and the guns, for bots-fast.cjs.
const world=`(()=>{const M=GM,near=(x,z,r)=>abs(x-M.X)<M.EDGE[0]+1+r&&abs(z-M.Z)<M.EDGE[1]+1+r,n=gunCards.length,G=[...Array(n).keys()],o=x=>Object.fromEntries(G.map(i=>[i,x(i)]).filter(e=>e[1]!=null))
 return {X:M.X,Z:M.Z,Y:GY,END:M.END,EDGE:M.EDGE,zone:M.zone,zy:M.floorAt(M.zone.u,M.zone.w,M.zone.h),spawns:[M.spawns(-1),M.spawns(1)],
 walls:compound.filter(o=>near(o.x,o.z,o.w+o.d)).map(({x,z,low,high,w,d,c,s})=>({x,z,low,high,w,d,c,s})),solids:solids.filter(o=>near(o.x,o.z,o.r)&&o.top-o.bottom>.3).map(({x,z,r,bottom,top})=>({x,z,r,bottom,top})),
 gun:{ids:gunIds,n,tier:o(i=>gunTier[i]),kick:o(i=>gunKick[i]),wait:o(i=>gunWait[i]),pel:o(i=>gunPellets[i]),reach:o(i=>gunReach[i]),rel:o(i=>gunReload[i]),cap:o(i=>propCapacity[i]),auto:G.filter(i=>gunAuto.has(i)),scoped:G.filter(i=>gunScoped.has(i)),kinds:o(i=>GunFeel.kinds[i]),aim:o(i=>GunFeel.aimTime?.(i)),
 power:G.map(i=>Object.fromEntries([105,41,28].map(p=>[p,Array.from({length:31},(_,d)=>+Arena.power(i,p,d*5).toFixed(1))])))}}})()`
module.exports={openMap,inPage}
if(require.main===module)(async()=>{const {browser,c,errors}=await openMap(file,map)
 try{
  if(matches==='dump'){require('fs').writeFileSync('Checks/world-'+map+'.json',JSON.stringify(await c.j(world)));console.log('saved Checks/world-'+map+'.json');return}
  const t=Date.now(),r=await c.j(inPage(map,+matches,mode,+level,ab==='ab'));console.log(map,mode,'level',level,ab||'',matches,'matches in',((Date.now()-t)/1000).toFixed(1)+' s');for(const [k,v] of Object.entries(r))console.log('  '+k.padEnd(11),JSON.stringify(v));if(errors.length)console.log('errors',errors.slice(0,3))}
 catch(e){console.log('FAIL',String(e.stack).slice(0,900));process.exitCode=1}
 finally{await Promise.race([browser.close(),new Promise(r=>setTimeout(r,1500))]);process.exit()}})()
