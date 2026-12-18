// Updater checks without Electron: node updater-test.cjs
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto')
const {GameUpdates,ONLINE,filename,publicKeys}=require('./desktop/updater.cjs')
const {publish}=require('./desktop/publish.cjs')
;(async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'canopy-update-')),at=n=>path.join(dir,n)
 const real=globalThis.fetch
 try{
  const pem=k=>k.export({format:'pem',type:'spki'})
  const ours=crypto.generateKeyPairSync('ed25519'),other=crypto.generateKeyPairSync('ed25519'),bad=crypto.generateKeyPairSync('ed25519')
  const trusted=pem(other.publicKey)+pem(ours.publicKey)
  await fs.writeFile(at('pub.pem'),trusted);await fs.writeFile(at('badpub.pem'),pem(bad.publicKey))
  for(const [n,k] of [['key',ours],['other',other],['bad',bad]])await fs.writeFile(at(n+'.pem'),k.privateKey.export({format:'pem',type:'pkcs8'}))
  const release=async(v,key='key',pub='pub')=>{await fs.writeFile(at('game.html'),'<!doctype html>'+v+'x'.repeat(2e5));return publish(v,at('feed'),at('game.html'),at(key+'.pem'),at(pub+'.pem'))}
  let offline=false,tamper=false
  globalThis.fetch=async url=>{
   assert(String(url).startsWith(ONLINE.base));if(offline)throw TypeError('fetch failed')
   const name=String(url).slice(ONLINE.base.length)
   let data;try{data=await fs.readFile(path.join(at('feed'),name))}catch{data=null}
   if(data&&tamper&&name.endsWith('.html')){data=Buffer.from(data);data[500]^=1}
   const r=new Response(data,{status:data?200:404});Object.defineProperty(r,'url',{value:'https://example.test/'+name});return r}
  const boot=()=>new GameUpdates(at('data'),trusted,'2.8.0').init()
  const start=async(u,fail)=>{let got=[];const v=await u.launch(async(d,ver)=>{got.push(ver);if(ver===fail)throw Error('broken')});await u.prune();return [v,got]}
  let u=await boot()
  await assert.rejects(u.online(),/No update has been published/)
  await release('2.8.0');assert.match(await u.online(),/2\.8\.0 is up to date/)
  await release('2.8.1');tamper=true;await assert.rejects(u.online(),/did not match/);tamper=false
  offline=true;await assert.rejects(u.online(),/Could not reach/);offline=false
  const seen=[];u.progress=(v,p)=>seen.push(p)
  const [a,b]=await Promise.all([u.online(true),u.online()]);assert.equal(a,b);assert.match(a,/2\.8\.1 is ready/);assert.equal(seen.at(-1),100)
  assert.deepEqual(await start(await boot()),['2.8.1',['2.8.1']])
  assert.deepEqual(await start(await boot()),['2.8.1',['2.8.1']])
  // A version that does not start goes back to the last good one and is not fetched again by itself.
  const m=await release('2.8.2','other');u=await boot();await u.online()
  assert.deepEqual(await start(u,'2.8.2'),['2.8.1',['2.8.2','2.8.1']])
  u=await boot();assert.match(await u.online(true),/did not start/);assert.equal(u.state.pending,null)
  assert(!(await fs.readdir(at('data'))).includes(filename(m)))
  await release('2.8.3');await u.online(true);assert.deepEqual(await start(await boot()),['2.8.3',['2.8.3']])
  assert.equal((await fs.readdir(at('data'))).filter(n=>n.endsWith('.html')).length,2)
  await fs.rm(at('feed'),{recursive:true});await release('2.9.0','bad','badpub');u=await boot()
  await assert.rejects(u.online(),/signature check failed/)
  assert.equal(publicKeys(await fs.readFile(path.join(__dirname,'desktop/update-public.pem'))).length,2)
  console.log('Updater checks passed')
 }finally{globalThis.fetch=real;await fs.rm(dir,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1})
