// The Infinite sticky bombs setting. npm run test:sticky
const assert=require('node:assert/strict'),failed=[]
const check=(name,fn)=>{try{fn();console.log('ok   '+name)}catch(e){failed.push(name);console.log('FAIL '+name+'  '+String(e.message).slice(0,500))}}
require('./camp-harness.cjs')('Checks/Sticky.html',async({p,q,shot,start,errors})=>{
 await start()
 const j=async s=>JSON.parse(await q(`JSON.stringify(${s})`))
 const tap=async(a,n=45)=>{await q(`kq.live(()=>{inputAction('${a}',true);inputAction('${a}',false)});kq.step(${n});0`)}
 const placed=()=>j('[...thrownTokens.values()].filter(o=>o.kind).length'),stock=()=>j('trailStock[0][1]')
 const reset=()=>q("holsterToken();for(const o of thrownTokens.values())o.art.removeFromParent();thrownTokens.clear();newStock();pitch=-1.1;kq.step(5);0")
 await q("for(const a of actors.slice(1)){a.hp=0;a.root.visible=a.shadow.visible=false};prefs.endlessSticky=false;0");await reset()

 // ---- off: the kit still runs out
 for(let i=0;i<4;i++){await tap('KeyT');if(await j('!!heldToken'))await tap('Mouse0',60)} // an empty hand would fire the gun at them
 let n=await placed(),left=await stock();check('off: three in the kit, then none',()=>assert.deepEqual([n,left],[3,0]))
 await tap('KeyY',3);n=await placed();check('off: all three go off together',()=>assert.equal(n,0))

 // ---- the real switch in Settings
 await q("$('endlessSticky').checked=true;$('endlessSticky').dispatchEvent(new Event('change',{bubbles:true}));0")
 const on=await j('[prefs.endlessSticky,JSON.parse(localStorage.getItem(prefsKey)).endlessSticky]');check('the switch turns on and is remembered',()=>assert.deepEqual(on,[true,true]))
 await tap('KeyT',50);let held=await j('[heldToken?.kind,document.getElementById("ammo").textContent]')
 check('can be drawn with an empty kit',()=>assert.equal(held[0],1))
 for(let i=0;i<4;i++){await q(`yaw+=.5;0`);await tap('Mouse0',40)}
 n=await placed();held=await j('heldToken?.kind');check('four clicks place four, next one stays in hand',()=>assert.deepEqual([n,held],[4,1]))
 await q('kq.show();0');const ammo=await j('document.getElementById("ammo").textContent');check('ammo reads infinite',()=>assert.equal(ammo,'∞'));await shot('sticky-four')
 // Enemies spread around the player, clear of one another.
 await q("window.foes=actors.slice(1,5);foes.forEach((a,i)=>{a.hp=100;place(a,player.root.position.x+1.6*cos(i*1.57),player.root.position.z+1.6*sin(i*1.57))});0")
 await tap('KeyY',2);n=await placed();const hp=await j('foes.map(a=>a.hp)');check('one trigger sets off all four',()=>{assert.equal(n,0);assert.ok(hp.every(v=>v<=0),hp.join())})
 await q('kq.show();0');await shot('sticky-blast')
 for(let i=0;i<30;i++){await q('yaw+=.21;0');await tap('Mouse0',32)}
 n=await placed();check('thirty in a row',()=>assert.equal(n,30))
 // Saved and loaded with more than the old limit of 24 down.
 await q('window.row=expeditionRow(true);for(const o of thrownTokens.values())o.art.removeFromParent();thrownTokens.clear();applyExpedition(JSON.parse(JSON.stringify(row)),true);0')
 n=await placed();check('a save keeps all thirty',()=>assert.equal(n,30))
 const worst=await j("(()=>{acceptToken({op:'signal'},1);let w=0,f=0;while([...thrownTokens.values()].some(o=>o.kind)&&f<200){const t=performance.now();kq.step(1);w=Math.max(w,performance.now()-t);f++}return [f,Math.round(w)]})()")
 console.log('     frames, worst ms:',worst.join(', '));check('thirty clear within half a second',()=>assert.ok(worst[0]<=30))
 // A co-op partner's placement counts on their own setting.
 const guest=await j("(()=>{const b=basinPeer;b.hp=100;const at=b.root.position;trailStock[1][1]=0;const go=free=>acceptToken({op:'stick',p:[at.x,at.y+1,at.z],v:[0,1,0],free},2);go(false);const a=thrownTokens.size;go(true);return [a,thrownTokens.size]})()")
 check('partner: only with the setting',()=>assert.deepEqual(guest,[0,1]))
 await q("$('options').showModal();0");await shot('sticky-settings');await q("$('options').close();0")
 check('no page errors',()=>assert.deepEqual(errors,[]))
}).then(()=>{if(failed.length){console.log(failed.length+' failed');process.exit(1)}console.log('sticky checks passed')}).catch(e=>{console.error(e);process.exit(1)})
