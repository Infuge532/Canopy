// Standalone offline fixture for story character data, independent of rendering.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs')
const {id,roles}=require('../../data/characters/story.json')
const prisoners=require('../../data/characters/prisoners.json'),squad=require('../../data/squad.json')
const counts={jackson:1,miller:1,hayes:1,prisoner:10,player:10,guard:6}
assert.equal(id,'story')
assert.deepEqual(Object.keys(roles).sort(),Object.keys(counts).sort())
for(const [role,rows] of Object.entries(roles)){
 assert.equal(rows.length,counts[role])
 for(const [index,row] of rows.entries()){
  assert.deepEqual([row.role,row.index,row.model,row.skeleton,row.motion],[role,index,'field','mixamo','field-mocap'])
  for(const text of [row.name,row.voice,row.trait,row.ai,row.build,row.uniform,row.gear.helmet,row.gear.kit,row.face.detail,row.face.style])assert.ok(typeof text==='string'&&text.trim())
  assert.ok(row.age>=19&&row.age<65&&row.height>=1.6&&row.height<1.95&&row.width>=.8&&row.width<1.2)
  for(const k of ['skin','eyes','hair'])assert.match(row.face[k],/^#[a-f0-9]{6}$/i)
  assert.ok(['none','stubble','full','goatee'].includes(row.face.beard))
  for(const k of ['armor','stride','near','foot','health','speed'])assert.ok(Number.isFinite(row.stats[k])&&row.stats[k]>=0)
  if(role==='prisoner')for(const k of ['name','trait','voice'])assert.equal(row[k],prisoners[index][k])
  if(role==='guard'){assert.equal(row.language,'ja');assert.equal(row.gear.helmet,index%2?'cap':'type90')}
  if(role==='player'){
   assert.equal(row.name,squad.callsigns[index])
   assert.equal(row.voice,squad.voices[index].toLowerCase())
   assert.equal(row.gear.helmet,['netted','canvas','bare'][index%3])
  }
 }
 for(const key of ['name','voice','face'])assert.equal(new Set(rows.map(r=>JSON.stringify(r[key]))).size,rows.length)
}
assert.equal(roles.jackson[0].height,1.83)
assert.equal(roles.jackson[0].age,55)
assert.equal(roles.prisoner[2].gear.helmet,'bandana')
assert.deepEqual(roles.hayes[0],{...roles.prisoner[0],role:'hayes'})
assert.equal(new Set(roles.guard.map(r=>r.uniform)).size,3)
const out=path.resolve(__dirname,'../../evidence/5/interface')
fs.mkdirSync(out,{recursive:true})
const summary={counts,profiles:Object.values(roles).flat().length,distinctPeople:28,sharedModel:'field',passed:true}
fs.writeFileSync(path.join(out,'profiles.json'),JSON.stringify(summary,null,2))
console.log(summary)
