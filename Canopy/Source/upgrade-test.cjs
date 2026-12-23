// Gun upgrades without a browser: prices, levels, stats, per-game saving and the shot
// code a partner sends. npm run test:upgrades. The shop screen itself is
// checked in a browser by npm run test:gunsmith.
const fs=require('fs'),vm=require('node:vm'),path=require('path'),assert=require('node:assert/strict')
process.chdir(__dirname)
const src=n=>fs.readFileSync(path.join('src',n),'utf8')
const cut=(text,from,to)=>{const a=text.indexOf(from),b=to?text.indexOf(to,a):text.length;if(a<0||b<0)throw Error('Missing '+from);return text.slice(a,b)}
// Only the stat tables and helpers, not the art that needs WebGL.
const code=[
 cut(src('viewProps.js'),'const propNames=','function scopedIn'),
 'let propIndex=0;const Smash={carry:1};',
 cut(src('arsenal.js'),'const gunCards=','const Arsenal='),
 cut(src('arsenal.js'),'const gunPellets=','let pelletTags'),
 src('gunsmith.js'),
 ';Object.assign(globalThis,{Gunsmith,propCapacity,propStock,gunWait,gunReload,gunKick,gunPellets,gunReach,gunPower,gunBoostOf,gunFarOf,gunUpCode,gunShotCode,gunReachOf,setIndex:i=>propIndex=i})'
].join('\n')
function world(store={}){
 const ctx={Math,JSON,Number,Object,Array,Set,Map,String,console,
  localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]}},
  Economy:{cash:0,earn(n){this.cash+=n}},Arsenal:{has:g=>g===0},
  weapon:2,unarmed:false,ammo:30,zoom:0,state:'play',rig:{children:[]},viewModels:[],
  noise(){},tone(){},clack(){},clamp:(x,a=0,b=1)=>Math.min(b,Math.max(a,x))}
 vm.createContext(ctx);vm.runInContext(code,ctx,{filename:'upgrades.js'})
 ctx.Gunsmith.step(0)
 return ctx
}
const failed=[],check=(name,fn)=>{try{fn();console.log('ok   '+name)}catch(e){failed.push(name);console.log('FAIL '+name+'  '+e.message.slice(0,400))}}
const near=(a,b,msg)=>assert.ok(Math.abs(a-b)<1e-9,msg+': '+a+' vs '+b)

const store={}
let w=world(store),G=w.Gunsmith
const base={wait:w.gunWait.slice(),reload:w.gunReload.slice(),kick:w.gunKick.slice(),cap:w.propCapacity.slice(),spread:[w.gunPellets[5][1],w.gunPellets[6][1]]}

check('every gun has a name and can be tuned',()=>{
 assert.equal(G.GUNS.length,50);for(let g=0;g<50;g++){if([11,34,43,44,46].includes(g)){assert.ok(!G.GUNS[g]);continue}assert.ok(G.GUNS[g]);for(const k in G.TUNES)assert.ok(G.tunePrice(g,k)>0)}
})
check('every gun but the sawed-off takes at least one part',()=>{for(let g=0;g<50;g++)if(G.GUNS[g])assert.equal(Object.values(G.PARTS).some(p=>p.guns.includes(g)),g!==6,'gun '+g)})
check('parts only where they fit',()=>{
 for(const g of [3,9,13,15])assert.ok(!G.PARTS.scope.guns.includes(g),'scoped gun '+g)
 assert.ok(!G.PARTS.scope.guns.includes(12)&&G.PARTS.mag.guns.includes(12)&&G.PARTS.scope.guns.includes(14),'new guns')
 assert.ok(!G.PARTS.scope.guns.includes(5)&&!G.PARTS.silencer.guns.includes(6)&&!G.PARTS.mag.guns.includes(4))
 assert.ok(G.PARTS.silencer.guns.includes(10)&&G.PARTS.mag.guns.includes(8)&&G.PARTS.scope.guns.includes(7))
})
check('stock guns are unchanged',()=>{assert.equal(G.code(7),0);assert.equal(JSON.stringify(w.gunWait),JSON.stringify(base.wait));assert.equal(JSON.stringify(w.propCapacity),JSON.stringify(base.cap))})
check('cannot buy without the cash',()=>{assert.equal(G.tune(7,'damage'),false);assert.equal(G.level(7,'damage'),0)})
check('prices climb with each level and with rarer guns',()=>{
 assert.ok(G.tunePrice(7,'damage',1)>G.tunePrice(7,'damage',0));assert.ok(G.tunePrice(10,'reload')>G.tunePrice(0,'reload'))
 for(let g=0;g<16;g++)for(const k in G.TUNES)assert.equal(G.tunePrice(g,k)%5,0)
 assert.ok(G.tunePrice(14,'damage')>G.tunePrice(12,'damage')&&G.tunePrice(12,'damage')>G.tunePrice(10,'damage'),'mythic above legendary above Midas')
})
check('three levels, each paid for',()=>{
 w.Economy.cash=5000;let spent=0
 for(let n=0;n<3;n++){spent+=G.tunePrice(7,'damage');assert.equal(G.tune(7,'damage'),true)}
 assert.equal(G.tune(7,'damage'),false,'no fourth level');assert.equal(G.level(7,'damage'),3);assert.equal(w.Economy.cash,5000-spent)
})
check('fire rate, reload and recoil follow the levels',()=>{
 G.tune(2,'rate');G.tune(2,'rate');G.tune(8,'reload');G.tune(8,'reload');G.tune(8,'reload');G.tune(4,'control')
 near(w.gunWait[2],base.wait[2]*.88,'SMG wait');near(w.gunReload[8],base.reload[8]*1.36,'Hammer reload');near(w.gunKick[4],base.kick[4]*.85,'Magnum kick')
 near(w.gunWait[0],base.wait[0],'rifle untouched')
})
check('shotgun recoil tune-up tightens the pellets',()=>{G.tune(5,'control');G.tune(5,'control');near(w.gunPellets[5][1],base.spread[0]*.76,'Trench spread');near(w.gunPellets[6][1],base.spread[1],'Sawed-off untouched')})
check('bigger mag on a found gun',()=>{assert.equal(G.buy(7,'mag'),true);assert.equal(w.propCapacity[7],45);assert.equal(G.buy(4,'mag'),false);assert.equal(G.buy(5,'scope'),false)})
check('shot code carries damage and range',()=>{
 G.tune(7,'range');G.tune(7,'range');assert.equal(G.code(7),14)
 near(w.gunBoostOf(14),1.24,'boost');near(w.gunFarOf(14),1.2,'far');near(w.gunReachOf(7),68*1.2,'reach')
 assert.equal(w.gunShotCode(7),14)
})
check('a bad code from a partner counts as stock',()=>{for(const u of [99,-1,'3',1.5,null,undefined,16])assert.equal(w.gunUpCode(u),0,String(u));near(w.gunBoostOf(1e9),1,'boost')})
check('range keeps the SMG and shotgun strong farther out',()=>{
 assert.ok(w.gunPower(41,2,30,100,1,1.3)>w.gunPower(41,2,30));assert.ok(w.gunPower(41,5,20,100,8,1.3)>w.gunPower(41,5,20,100,8))
 assert.equal(w.gunPower(105,3,100),105);assert.equal(w.gunPower(41,3,100),400)
})
check('crates offer parts first, then tune-ups',()=>{
 const one=g=>g===1
 assert.ok(G.spare(one).every(([g,k])=>g===1&&G.PARTS[k]))
 for(const k of Object.keys(G.PARTS))G.give(1,k)
 const left=G.spare(one);assert.ok(left.length&&left.every(([g,k])=>g===1&&G.TUNES[k]))
 G.give(1,'reload');assert.equal(G.level(1,'reload'),1);assert.equal(G.label('reload'),'Reload tune-up')
})
check('count shows how far a gun is upgraded',()=>{assert.equal(JSON.stringify(G.count(1)),'[4,18]');assert.equal(JSON.stringify(G.count(6)),'[0,15]')})
// Upgrades belong to one game: they travel inside its save and nowhere else.
check('a saved game brings back its own parts and tune-ups',()=>{
 const snap=()=>JSON.parse(JSON.stringify([G.inspect().lv,G.inspect().own,G.inspect().on,w.gunWait,w.propCapacity])),before=snap()
 const saved=JSON.parse(JSON.stringify(G.save()))
 w=world(store);G=w.Gunsmith
 assert.equal(G.code(7),0,'a fresh start has plain guns')
 G.load(saved)
 assert.deepEqual(snap(),before)
 assert.ok(Object.keys(before[0]).length>=5&&Object.keys(before[1]).length>=3,'the run had upgrades to keep')
})
check('a part taken off stays off in the save',()=>{
 G.toggle(7,'mag');const d=JSON.parse(JSON.stringify(G.save()));assert.equal(d['7:mag'],0)
 const o=world();o.Gunsmith.load(d);assert.equal(o.propCapacity[7],o.Gunsmith.inspect().cap[7]);assert.equal(o.Gunsmith.inspect().own['7:mag'],true);assert.equal(w.propCapacity[7],30)
 G.toggle(7,'mag')
})
check('nothing is kept on the device',()=>{assert.deepEqual(Object.keys(store),[])})
check('a device copy from 2.16 is cleared, not used',()=>{
 const old={'canopy.gunsmith.v1':JSON.stringify({own:{'0:mag':true},on:{},lv:{'0:damage':3}})}
 const o=world(old);assert.equal(o.propCapacity[0],30);assert.equal(o.Gunsmith.level(0,'damage'),0);assert.deepEqual(Object.keys(old),[])
})
check('a 2.17.0 save with parts for the first four guns loads',()=>{
 const o=world();o.Gunsmith.load({'0:mag':1,'0:silencer':1,'0:scope':0})
 assert.equal(o.propCapacity[0],45);assert.deepEqual({...o.Gunsmith.save()},{'0:mag':1,'0:silencer':1,'0:scope':0})
})
check('a damaged save only gives real upgrades',()=>{
 const o=world();o.Gunsmith.load({'0:mag':'x','6:scope':1,'99:mag':1,'1:mag':1,'7:damage':9,'7:range':2,'5:rate':1.5,'2:fly':1})
 assert.equal(JSON.stringify(o.Gunsmith.save()),JSON.stringify({'1:mag':1,'7:range':2}))
 o.Gunsmith.load(null);assert.equal(JSON.stringify(o.Gunsmith.save()),'{}')
})
check('reset clears everything (a new game)',()=>{G.reset();assert.equal(JSON.stringify(G.save()),'{}');assert.equal(G.code(7),0);assert.equal(JSON.stringify(w.gunWait),JSON.stringify(base.wait));assert.equal(JSON.stringify(w.propCapacity),JSON.stringify(base.cap))})
if(failed.length){console.log(failed.length+' failed');process.exit(1)}
console.log('upgrade checks passed')
