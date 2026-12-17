// Read the game's own squad rules so the recorded order uses the same call
// signs, teams and wording as the corresponding in-game assignment.
'use strict'
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const root=path.resolve(__dirname,'../..')
const read=p=>fs.readFileSync(path.join(root,p),'utf8').replace(/^\uFEFF/,'')
const dialogue=JSON.parse(read('data/missions/01-bamboo/dialogue.json'))
const DATA={prisoners:JSON.parse(read('data/characters/story.json')).roles.prisoner,squadJobs:JSON.parse(read('data/squadJobs.json'))}
const signs=JSON.parse(read('data/squad.json')).callsigns
const orders=vm.runInNewContext(read('Canopy/Source/src/jobs.js')+'\nMissionJobs.orders',{DATA,$:()=>({style:{}}),Campaign:{register(){}}})
const all={}
for(const cue of dialogue.orders){
 const lines={}
 for(let count=4;count<=10;count++){
  const members=signs.slice(0,count).map((sign,id)=>({sign,id}))
  const group=orders({mission:{dialogue},step:{chapter:cue.chapter},members}).group
  if(group!==cue.group)lines[count]=group
 }
 if(Object.keys(lines).length)all[cue.id]=lines
}
process.stdout.write(JSON.stringify(all))

