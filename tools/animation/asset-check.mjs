// Inspect real Blender exports and rehearse a compressed round trip without
// replacing the production GLBs. Preserve vertex order where IDs are used.
import {NodeIO} from '@gltf-transform/core'
import {ALL_EXTENSIONS} from '@gltf-transform/extensions'
import {meshopt} from '@gltf-transform/functions'
import {MeshoptEncoder,MeshoptDecoder} from 'meshoptimizer'
import {strict as assert} from 'node:assert'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {dirname,resolve} from 'node:path'
import validator from 'gltf-validator'
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..'),src=resolve(root,'Canopy/Source')
await Promise.all([MeshoptEncoder.ready,MeshoptDecoder.ready])
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder})
const result={}
mkdirSync(resolve(src,'Checks'),{recursive:true})
for(const p of ['bear','villager','flightBird']){
 const name=resolve(src,'assets/'+p+'.glb'),bytes=readFileSync(name)
 const report=await validator.validateBytes(new Uint8Array(bytes),{maxIssues:80})
 const doc=await io.read(name),data=doc.getRoot()
 const actions=data.listAnimations().map(a=>a.getName())
 assert(actions.length>0&&new Set(actions).size===actions.length)
 const skins=data.listSkins().map(s=>s.listJoints().map(j=>j.getName()))
 assert(skins.length&&skins[0].length)
 let count=0
 for(const action of data.listAnimations()){
  for(const sampler of action.listSamplers()){
   let prev=-1
   for(let x of sampler.getInput().getArray()){
    assert(Number.isFinite(x)&&x>prev&&Math.abs(x*60-Math.round(x*60))<.0001)
    count++;prev=x
   }
  }
 }
 const entry=result[p]={bytes:bytes.length,actions,skins,trackSamples:count,errors:report.issues.numErrors,warnings:report.issues.numWarnings,codes:[...new Set(report.issues.messages.map(m=>m.code))]}
 if(p==='bear'){
  const bindings=g=>Object.fromEntries(g.listNodes().filter(n=>n.getSkin()).map(n=>[n.getName(),n.getSkin().listJoints().map(j=>j.getName())]))
  const expected=bindings(data)
  await doc.transform(meshopt({encoder:MeshoptEncoder,level:'medium'}))
  let compressed=await io.writeBinary(doc)
  let check=(await io.readBinary(compressed)).getRoot()
  assert.deepEqual(check.listAnimations().map(a=>a.getName()),actions)
  assert.deepEqual(bindings(check),expected)
  entry.rehearsalBytes=compressed.length
  writeFileSync(resolve(src,'Checks/Meshopt-test.glb'),compressed)
 }
 console.log(p,count,actions.length,entry.errors,entry.warnings,entry.codes,entry.rehearsalBytes)
}
writeFileSync(resolve(root,'evidence/asset-check.json'),JSON.stringify(result,null,2))
if(Object.values(result).some(a=>a.errors))process.exitCode=1
