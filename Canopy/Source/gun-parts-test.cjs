// Gun parts, without a browser. npm run test:parts
// Builds every part of every gun and checks that each named part can be
// changed, that no part is simply the best, that bots keep standard guns, and
// that saved picks survive a restart and bad data.
// It runs on the bench gunworks-test.cjs sets up. `node gun-parts-test.cjs 0/3`
// builds only a third of the guns, so the parts can run side by side.
const fs=require('fs'),assert=require('node:assert/strict'),vm=require('node:vm'),path=require('path')
process.chdir(__dirname)
const [part,of]=(process.argv[2]||'0/1').split('/').map(Number)
const bench=fs.readFileSync('gunworks-test.cjs','utf8').split('\nconst w=ctx')[0]
const extra=`
let basin=null,stance=1;const stride={prone:0},store={},localStorage={getItem:k=>store[k]??null,setItem(k,v){store[k]=String(v)}}
const rig=new T.Group(),flash=new T.Object3D(),wornModels=[],GunFeel={forget(){}},GunMotion={forget(){}},ReloadWorks={prepare(){},wear(i,m){wornModels.push([i,m])}};let compactFrame=null
rig.userData.sightY=.094
`
const props=fs.readFileSync('src/viewProps.js','utf8'),glass=n=>props.match(new RegExp('^const '+n+'=.*$','m'))[0]
const src=bench.replace("';Object.assign(globalThis,{T,",JSON.stringify('\n'+glass('gunGlass')+extra).replace(/\$/g,'$$$$')+"+fs.readFileSync('src/gunParts.js','utf8')+';Object.assign(globalThis,{GunParts,ReloadWorks,rig,store,gunIds,wornModels,gunPellets,propCapacity,gunKick,gunWait,gunReload,play:v=>{basin=v?{pvp:true}:null},T,")
assert.notEqual(src,bench)
const box=vm.runInThisContext('(function(require,__dirname,process){'+src+'\nreturn {w:ctx,failed,check}})',{filename:'bench.js'})(require,__dirname,process)
const {w,failed,check}=box,T=w.T,P=w.GunParts
w.Arsenal.prepare();w.kitRifle(w.rig)
const guns=w.gunIds,mine=guns.filter((_,n)=>n%of===part),size=g=>new T.Box3().setFromObject(g)
if(part===0){
 check('every named part of every gun can be changed',()=>{
  const miss=[];for(const i of guns)for(const n of w.Arsenal.pieces(i).keys())if(!P.spots(i).has(P.spotOf[n]))miss.push(w.gunCards[i].name+': '+n)
  assert.deepEqual(miss,[])
 })
 check('every gun can change its sight, and a scope shows as much as it says',()=>{
  for(const i of guns){const l=P.spots(i).get('sight');assert.ok(l.length>=5,'sights on '+i);assert.ok(l.some(o=>o.fx.fov||P.sum(i,{sight:o.id}).fov),'no scope for '+i)}
 })
 check('each part that helps with something costs something',()=>{
  const free=[],low={aim:1,run:1,kick:1,rate:-1,reload:-1,reach:-1,cap:-1}
  for(const i of guns)for(const [s,l] of P.spots(i))for(const o of l.slice(1)){
   let good=0,bad=0
   for(const [t,n] of P.words(i,s,o)){if(n>0)good++;if(n<0)bad++}
   // What the standard part gave and this one does not is a cost too.
   const had=P.words(i,s,l[0]).filter(([,n])=>n>0).map(([t])=>t),has=P.words(i,s,o).map(([t])=>t);if(had.some(t=>!has.includes(t)))bad++
   // Sights trade speed for what you see through them, chokes tight for wide.
   if(s==='sight'||o.fx.spread)good++,bad++
   if(!good||!bad)free.push(i+' '+s+' '+o.id+' +'+good+' -'+bad)
  }
  assert.deepEqual(free,[])
 })
 check('names are never the same twice in one spot',()=>{for(const i of guns)for(const [s,l] of P.spots(i))assert.equal(new Set(l.map(o=>o.name)).size,l.length,i+' '+s+' '+l.map(o=>o.name))})
 check('damage is not something a part can change',()=>{assert.ok(!fs.readFileSync('src/gunParts.js','utf8').match(/\bbite\b|\bdamage:/))})
 check('the handling goes back to standard, and bots never leave it',()=>{
  const was=JSON.stringify([w.gunWait,w.gunKick,w.gunReload,w.propCapacity,w.gunPellets,[...w.gunScoped]]),hold=JSON.stringify(w.gunHold),bots=JSON.stringify(P.stock.gunWait)
  w.play(true);P.equip({7:{sight:'scope',mag:'a',bolt:'a',stock:'precision'},5:{muzzle:'choke'},0:{sight:'prism'}})
  assert.ok(w.propCapacity[7]>P.stock.propCapacity[7]&&w.gunKick[7]<P.stock.gunKick[7]&&w.gunWait[7]<P.stock.gunWait[7]&&w.gunScoped.has(7)&&w.gunScoped.has(0),'nothing changed')
  assert.equal(JSON.stringify(P.stock.gunWait),bots)
  P.equip({});w.play(false);assert.equal(JSON.stringify([w.gunWait,w.gunKick,w.gunReload,w.propCapacity,w.gunPellets,[...w.gunScoped]]),was);assert.equal(JSON.stringify(w.gunHold),hold)
  assert.equal(P.aim(7),1);assert.equal(P.far(5),1)
 })
 check('picks are kept, and bad or old data is left out',()=>{
  P.choose(7,'sight','red');P.choose(7,'mag','b');P.choose(0,'stock','fold');P.choose(7,'mag','std')
  assert.equal(w.store['canopy-gun-parts'],JSON.stringify({0:{stock:'fold'},7:{sight:'red'}}));P.strip(7);assert.equal(P.mine(7),null)
  for(const bad of [null,5,'x',[],{sight:'nope'},{nope:'a'},{sight:5},{sight:'std'}])assert.equal(P.clean(7,bad),null,JSON.stringify(bad))
  assert.equal(P.clean(999,{sight:'red'}),null);assert.deepEqual({...P.clean(7,{sight:'red',x:1,mag:{}})},{sight:'red'})
  assert.ok(!Object.keys(w.store).includes('canopy-arena-loadout'),'the three guns are not touched')
 })
}
if(of>1||process.argv[2]===undefined)check('every part builds on its gun ('+mine.length+' guns)',()=>{
 const bad=[];let n=0
 for(const i of mine){
  const plain=w.Arsenal.custom(i,null),home=size(plain).getSize(new T.Vector3()),plainU=plain.userData
  for(const [s,l] of P.spots(i))for(const o of l.slice(1)){
   n++
   try{
    const f={[s]:o.id},g=w.Arsenal.custom(i,P.plan(i,f)),b=size(g).getSize(new T.Vector3()),u=g.userData
    let tris=0,meshes=0;g.traverse(m=>{if(m.isMesh){meshes++;tris+=m.geometry.attributes.position.count/3;if(!isFinite(m.geometry.attributes.position.array[0]))throw Error('bad shape')}})
    if(meshes>17)bad.push(i+' '+s+' '+o.id+' '+meshes+' draw calls')
    if(b.z>home.z*1.5+.1||b.y>home.y*1.7+.1||b.x>.2)bad.push(i+' '+s+' '+o.id+' size '+b.toArray().map(v=>v.toFixed(2)))
    if(s==='sight'&&!(u.sightAt>.05&&u.sightAt<.17))bad.push(i+' '+o.id+' sight line '+u.sightAt)
    if(o.fx.fov&&!u.eye)bad.push(i+' '+o.id+' has no eyepiece')
    if(s==='rail'&&o.type==='laser'&&!u.laser)bad.push(i+' laser has no lens')
    for(const k of ['bolt','slide','mag','drum','cyl'])if(plainU[k]&&!u[k]&&!(s==='mag'))bad.push(i+' '+s+' '+o.id+' lost its '+k)
    g.traverse(m=>{if(m.isMesh)m.geometry.dispose()})
   }catch(e){bad.push(i+' '+s+' '+o.id+' '+String(e.message).slice(0,80))}
  }
 }
 console.log('     '+n+' parts');assert.deepEqual(bad.slice(0,30),[])
})
console.log(failed.length?failed.length+' failed':'All good');process.exit(failed.length?1:0)
