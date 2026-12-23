// Some walls have a bunk or shelves behind them, so not every hole is a way through.
// A real practice match: does a bot's map learn of a hole a grenade made, and
// what does that cost? node smash-holes-qa.cjs <qa build> <map>
const {openArena}=require('./arena-harness.cjs')
;(async()=>{const [,,file,map]=process.argv,{browser,all,errors}=await openArena({file,names:['Juniper'],width:640,height:400}),c=all[0];let bad=0;const ok=(n,v,x='')=>{if(!v)bad++;console.log(v?'ok  ':'FAIL',map,n,x)}
try{
 await c.q("prefs.immortal=true;startBasin('solo');0");await c.until("state==='play'&&player.hp>0",30000)
 await c.q("Arena.open('pvp-practice','','Juniper');0");await c.until("!$('pvpRoom').hidden&&Arena.room.players.size===2")
 await c.q(`$('pvp${map[0].toUpperCase()+map.slice(1)}').click();for(const x of Arena.room.players.values())x.ready=true;Arena.again();0`);await c.until("state==='play'&&Arena.room.phase==='play'",40000);await c.p.waitForTimeout(1500)
 const key=map==='ring'?'town':map
 const pick=JSON.parse(await c.q(`(()=>{const B=Bots._t,len=l=>l?l.length:999,out=[];window.HOLES=[];for(const p of Smash.pieces['${key}']){if(!(p.heavy&&p.kind==='wall')||p.frame.y1-p.frame.y0<1.9)continue
  for(let s=min(1.4,p.frame.L/2);s<=max(p.frame.L-1.3,p.frame.L/2);s+=.7){const m=p.frame.o.clone().addScaledVector(p.frame.d,s);m.y+=p.frame.y0;const a=m.clone().addScaledVector(p.n,1.1),b=m.clone().addScaledVector(p.n,-1.1),A=B.standAt(a.x,a.z,m.y),C=B.standAt(b.x,b.z,m.y);if(A==null||C==null||A<0||C<0||A===C)continue
   const ga=B.at(A),gb=B.at(C);if(hypot(ga.x-a.x,ga.z-a.z)>.6||hypot(gb.x-b.x,gb.z-b.z)>.6||abs(ga.y-m.y)>.5||abs(gb.y-m.y)>.5)continue
   const l=len(B.route(A,C,null,60000));if(l>7){HOLES.push({A,C,l,m,p});break}}}
  return JSON.stringify(HOLES.map(h=>h.l))})()`))
 ok('walls that a bot has to go round',pick.length>0,pick.join(' '))
 await c.q("for(const h of HOLES.slice(0,6)){const at=h.m.clone().addScaledVector(h.p.n,.5);at.y+=.15;Smash.boom(at,8.2)}0");await c.p.waitForTimeout(1500)
 const after=JSON.parse(await c.q(`JSON.stringify(HOLES.slice(0,6).map(h=>{const l=Bots._t.route(h.A,h.C,null,60000);return l?l.length:999}))`)),better=after.filter((n,i)=>n<pick[i]).length
 ok('the way through is known',better>=Math.ceil(after.length*.6),after.join(' '))
 if(process.env.WHY)console.log(await c.q(`JSON.stringify(HOLES.slice(0,1).map(h=>{const M=Arena.walled(),G=Bots._t.grid,g=[];for(let j=-4;j<=4;j++){let r='';for(let i=-6;i<=6;i++){const k=Bots._t.cell(h.m.x+i*.5,h.m.z+j*.5);r+=k>=0&&G.ok[k]?'.':'#'}g.push(r)}return {u:h.m.x-M.X,w:h.m.z-M.Z,g,near:compound.filter(o=>hypot(o.x-h.m.x,o.z-h.m.z)<2.2+o.w*.5&&o.high>h.m.y+.3&&o.low<h.m.y+1.6).map(o=>[o.x-M.X,o.low-h.m.y,o.high-h.m.y,o.z-M.Z,o.w,o.d].map(v=>+v.toFixed(2)).join(',')+o.m)}}))`))
 const ms=await c.q("(()=>{const t=performance.now();Bots.patch(HOLES.slice(0,1).map(h=>new T.Box3().setFromCenterAndSize(h.m,new V(4.5,3,4.5))));return +(performance.now()-t).toFixed(2)})()");ok('one hole costs the host under 10 ms',ms<10,ms)
 // The next round, and then a new match.
 await c.q("Smash.tidy();0");ok('open in the next round',(await c.q("HOLES[0].p.cells.filter(q=>q.gone).length"))>0)
 await c.q("Smash.reset();0");ok('mended for a new match',(await c.q(`Smash.pieces['${key}'].every(p=>!p.broken&&(!p.cells||p.cells.every(q=>!q.gone))&&!(p.hung||[]).some(h=>h.out))`)))
 ok('no errors',!errors.length,errors.slice(0,3).join(' | '))
}catch(e){bad++;console.log('STOPPED',String(e.stack||e).slice(0,700))}finally{await Promise.race([browser.close(),new Promise(r=>setTimeout(r,1500))]);process.exit(bad?1:0)}})()
