'use strict'
// Developer utility only. bundle.py deliberately excludes this file and all
// private signing material from both desktop distributions.
const fs = require('node:fs/promises')
const path = require('node:path')
const crypto = require('node:crypto')
const {APP,MAX_HTML,digest,filename,payload,authenticate,atomic,compare,publicKeys}=require('./updater.cjs')
const privateFile = path.resolve(process.env.CANOPY_SIGNING_KEY ||
  path.join(require('node:os').homedir(),'.canopy-release/release-key.pem'))
const publicFile = path.join(__dirname,'update-public.pem')
const defaultFeed = path.resolve(__dirname,'../../../Canopy-Updates')
const defaultGame = path.resolve(__dirname,'../../Canopy.html')
async function exists(file) {
  try { await fs.access(file); return true }
  catch (e) { if (e.code === 'ENOENT') return false; throw e }
}
async function init() {
  if (await exists(publicFile) || await exists(privateFile)) throw Error('Signing keys already exist. Refusing to replace them.')
  const pair=crypto.generateKeyPairSync('ed25519')
  await fs.mkdir(path.dirname(privateFile), {recursive:true,mode:0o700})
  await fs.writeFile(privateFile,pair.privateKey.export({format:'pem',type:'pkcs8'}),{flag:'wx',mode:0o600})
  await fs.writeFile(publicFile,pair.publicKey.export({format:'pem',type:'spki'}),{flag:'wx'})
  console.log('Created Ed25519 publisher keys. Keep the private file outside all distributions.')
}
async function publish(version, directory=defaultFeed, game=defaultGame, keyFile=privateFile, trustedFile=publicFile) {
  compare(version,'0.0.0')
  if (!/\.(?:htm|html)$/i.test(game)) throw Error('Expected the built game HTML.')
  const page=await fs.readFile(game)
  if (!page.length || page.length>MAX_HTML || !page.subarray(0,128).toString().toLowerCase().includes('<!doctype html>'))
    throw Error('Invalid game HTML.')
  if (page.includes('window.inspectWorld=') || page.includes('window.queryPose='))
    throw Error('Publish the regular game build without the inspection harness.')
  const key=crypto.createPrivateKey(await fs.readFile(keyFile))
  const trusted=publicKeys(await fs.readFile(trustedFile))
  if (key.asymmetricKeyType!=='ed25519' || !trusted.some(k=>k.equals(crypto.createPublicKey(key))))
    throw Error('The signing key does not match a public key packaged with Canopy.')
  const m={app:APP,format:1,version,bytes:page.length,sha256:digest(page)}
  m.signature=crypto.sign(null,payload(m),key).toString('base64')
  authenticate(m,trusted)
  await fs.mkdir(directory,{recursive:true})
  const manifest=path.join(directory,'manifest.json')
  const html=path.join(directory,filename(m))
  if (await exists(manifest)) {
    const last=authenticate(JSON.parse(await fs.readFile(manifest,'utf8')),trusted)
    if (compare(version,last.version)<0 || version===last.version && last.sha256!==m.sha256)
      throw Error('Choose a new version above '+last.version+' for changed content.')
  }
  if (await exists(html)) {
    if (digest(await fs.readFile(html))!==m.sha256) throw Error('The immutable file already exists with different bytes.')
  } else await atomic(html,page)
  // Make the manifest visible only after its immutable page is complete.
  await atomic(manifest,JSON.stringify(m,null,2)+'\n')
  return m
}
if (require.main===module) {
  const [version,dir,game]=process.argv.slice(2)
  const run=version==='--init'?init():publish(version,dir,game).then(m=>{
    console.log('Signed CANOPY',m.version,'in',path.resolve(dir||defaultFeed))
    console.log(filename(m),m.bytes,'bytes')
  })
  run.catch(e=>{console.error(e.message);process.exitCode=1})
}
module.exports={publish}
