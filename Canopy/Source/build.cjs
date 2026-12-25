const fs=require('fs'), zlib=require('node:zlib')
process.chdir(__dirname)
const read=n=>fs.readFileSync('src/'+n,'utf8').replace(/^\ufeff/,'')
const b64=b=>b.toString('base64')
async function main(){
let three=read('three.module.js').replace(/export \{ ([^\n]+?) \};/,(_,m)=>'return {'+m.replace(/(\w+) as (\w+)/g,'$2:$1')+'}')
let engine='const T=(()=>{'+three+'})();\n'
for(const [src,obj] of [['utils','U'],['skel','S'],['gltf','G'],['round','B']]){
let code=read(src+'.js').replace(/import \{([^}]+)\} from '([^']+)';/g,(_,list,mod)=>'const {'+list.replace(/(\w+) as (\w+)/g,'$1:$2')+'}='+(mod=='three'?'T':'U')+';').replaceAll('export function','function').replace(/export \{([^}]+)\};/,(_,m)=>'return {'+m.replace(/(\w+) as (\w+)/g,'$2:$1')+'}')
engine+='const '+obj+'=(()=>{'+code+'})();\n'
}
let assets,scans,grove
const snapshot=n=>JSON.parse(zlib.gunzipSync(fs.readFileSync('packed/'+n+'.json.gz')))
if(!process.argv.includes('--raw')){
    assets=snapshot('DATA'); scans=snapshot('SCANS'); grove=snapshot('GROVE')
}else{
if(!fs.existsSync('assets')||!fs.existsSync('scans')||!fs.existsSync('forest/island_tree_01.bin'))throw Error('Use the Full source archive to rebuild from original art.')
fs.mkdirSync('cache',{recursive:true})
const sharp=require('sharp')
assets={};scans={}
for(let file of fs.readdirSync('scans')){
if(file.endsWith('.gltf')){
let name=file.split('.')[0],g=JSON.parse(fs.readFileSync('scans/'+file))
g.buffers[0].uri='data:application/octet-stream;base64,'+b64(fs.readFileSync('scans/'+name+'.bin'))
for(let m of g.meshes)for(let p of m.primitives)delete p.material
delete g.images;delete g.textures;delete g.materials;scans[name]=g
}
if(file.endsWith('.jpg')&&!file.startsWith('island_')){
let cache='cache/'+file
if(!fs.existsSync(cache))await sharp('scans/'+file).resize(file.includes('nor_gl')?768:1024).jpeg({quality:90}).toFile(cache)
assets[file.split('.')[0]]='data:image/jpeg;base64,'+b64(fs.readFileSync(cache))
}}
for(const file of fs.readdirSync('assets')){
let name=file.split('.')[0]
if(file.endsWith('.ogg'))assets[name]=b64(fs.readFileSync('assets/'+file))
if(file.endsWith('.glb'))continue
if(file.endsWith('.jpg')&&!['brown_mud_03'].includes(name)){
let cache='cache/'+file
if(!fs.existsSync(cache)){
fs.mkdirSync('cache',{recursive:true})
await sharp('assets/'+file).resize(name=='sky'?3072:name=='env'?2048:1024).jpeg({quality:88}).toFile(cache)
}
assets[name]='data:image/jpeg;base64,'+b64(fs.readFileSync(cache))
}}
for(let n of ['field','rig','redfox'])assets[n]=b64(fs.readFileSync('cast/'+n+'.glb'))
await require("./outpost-build.cjs")(assets)
grove=await require('./forest-build.cjs')(assets)

if(process.argv.includes('--refresh')){
    for(const [n,obj] of Object.entries({GROVE:grove,SCANS:scans,DATA:assets}))
        fs.writeFileSync('packed/'+n+'.json.gz',zlib.gzipSync(JSON.stringify(obj),{level:3}))
}
}
for(let n of ['hatchet','stone_fire_pit','medical_box','brass_pan_01','food_apple_01','can_rusted','medical_tape','wooden_bowl_01'])assets[n]=fs.readFileSync('packed/'+n+'.gltf','utf8')
assets.xrHand=b64(fs.readFileSync('cast/hands/xr-hand-right.glb')) // WebXR generic hand, MIT, first-person glove (fpRig.js)
const poses=Object.fromEntries(['Open','Grab','Flat','Pinch'].map(n=>[n,Object.fromEntries(JSON.parse(fs.readFileSync('cast/'+n+'.json')).items.map(t=>[t.joint,Object.values(t.pose.position)]))]))
for(let id of ['pistol','smg','sniper','patrol'])assets[id]=b64(fs.readFileSync('assets/'+id+'.glb'))
assets.performance=JSON.parse(fs.readFileSync("cast/threshold.json","utf8"))
assets.locomotionRepair=JSON.parse(fs.readFileSync('cast/locomotion-repair.json','utf8'))
assets.handMotion=JSON.parse(fs.readFileSync('cast/handMotion.json','utf8').replace(/^\uFEFF/,''))
if(fs.existsSync('assets/villager.glb'))assets.villager=b64(fs.readFileSync('assets/villager.glb'))
assets.surge=b64(fs.readFileSync('assets/surge.glb'))
assets.plumeData=JSON.parse(fs.readFileSync('assets/plume.json','utf8'))
for(let k of [0,1])assets['thermal'+k]='data:image/png;base64,'+b64(fs.readFileSync('assets/plume-'+k+'.png'))
if(fs.existsSync('../../data/combat/camera.json'))assets.camera=JSON.parse(fs.readFileSync('../../data/combat/camera.json','utf8').replace(/^\uFEFF/,''))
const jsonData=p=>JSON.parse(fs.readFileSync('../../data/'+p+'.json','utf8').replace(/^\uFEFF/,''))
assets.region=jsonData('region')
if(fs.existsSync('assets/stairway.glb'))assets.stairway=b64(fs.readFileSync('assets/stairway.glb'))
assets.score={}
for(const key of ['quiet','tension','combat','hope','propeller']){
 const src='../../data/music/'+key+'.ogg'
 if(fs.existsSync(src))assets.score[key]=b64(fs.readFileSync(src))
}
if(fs.existsSync('../../data/dialogue/mission01.json')){
 const root='../../data/dialogue/',index=JSON.parse(fs.readFileSync(root+'mission01.json'))
 for(const [key,take] of Object.entries(index.clips)){
  if(!fs.existsSync(root+take.audio)||!fs.existsSync(root+take.viseme)){delete index.clips[key];continue}
  take.payload=b64(fs.readFileSync(root+take.audio))
  take.frames=JSON.parse(fs.readFileSync(root+take.viseme))
 }
 assets.speech=index
}
if(fs.existsSync('cast/field-capture.json'))assets.captured=JSON.parse(fs.readFileSync('cast/field-capture.json'))
if(fs.existsSync('assets/saw.glb'))assets.saw=b64(fs.readFileSync('assets/saw.glb'))
if(fs.existsSync('assets/wardrobe.glb'))assets.wardrobe=b64(fs.readFileSync('assets/wardrobe.glb'))
if(fs.existsSync('assets/transport.glb'))assets.transport=b64(fs.readFileSync('assets/transport.glb'))
assets.squad=jsonData('squad')
if(fs.existsSync('../../data/squadJobs.json'))assets.squadJobs=jsonData('squadJobs')
assets.missions=fs.readdirSync('../../data/missions',{withFileTypes:true}).filter(d=>d.isDirectory()).map(d=>{
 const dir='missions/'+d.name+'/'
 const m=jsonData(dir+'manifest')
 for(const name of fs.readdirSync('../../data/'+dir))if(name!=='manifest.json'&&name.endsWith('.json'))m[name.slice(0,-5)]=jsonData(dir+name.slice(0,-5))
 return m
}).sort((a,b)=>Number(a.number)-Number(b.number))
for(let i=1;i<=4;i++)if(!assets.missions.some(m=>Number(m.number)===i))assets.missions.push({id:'sealed'+i,number:String(i).padStart(2,'0'),title:'Classified',locked:true})
assets.missions.sort((a,b)=>Number(a.number)-Number(b.number))
assets.profiles={}
for(let f of fs.readdirSync('../../data/characters').filter(n=>n.endsWith('.json'))){
 const p=JSON.parse(fs.readFileSync('../../data/characters/'+f,'utf8').replace(/^\uFEFF/,''))
 if(f==='story.json'){assets.story=p;for(const entries of Object.values(p.roles))for(let [i,role] of entries.entries()){role.id=role.role+'-'+i;assets.profiles[role.id]=role}continue}
 if(f==='prisoners.json'){assets.prisoners=p;continue}
 if(!p.id||assets.profiles[p.id]||!p.stats?.stride)throw Error('Invalid character '+f)
 assets.profiles[p.id]=p
}
assets.customCast=require('./custom-cast.cjs')('../../data/characters/custom')
assets.response=JSON.parse(fs.readFileSync('../../data/combat/response.json','utf8'))
assets.movement=JSON.parse(fs.readFileSync('../../data/combat/movement.json','utf8'))
assets.survivalRules=JSON.parse(fs.readFileSync('../../data/combat/survival.json','utf8'))
assets.fieldSupplies=JSON.parse(fs.readFileSync('../../data/combat/fieldSupplies.json','utf8'))
assets.personalExpressions=JSON.parse(fs.readFileSync('cast/Residents.json','utf8'))
const portraitRoot='assets/source-art/Portraits/'
const portraitIndex=JSON.parse(fs.readFileSync(portraitRoot+'index.json','utf8'))
if(portraitIndex.length!==10||new Set(portraitIndex.map(r=>r.full)).size!==10)throw Error('Expected ten distinct portrait materials')
assets.portraits=portraitIndex.map(({name,full,mid},id)=>{
 const readPortrait=(suffix,hash)=>{
  const body=fs.readFileSync(portraitRoot+name+suffix+'.jpg')
  if(require('crypto').createHash('sha256').update(body).digest('hex')!==hash)throw Error('Corrupt texture for '+name)
  return b64(body)
 }
 assets['portrait'+id]='data:image/jpeg;base64,'+readPortrait('-mid',mid)
 return readPortrait('',full)
})
// Finished gun pictures, one per gun number (0.png to 35.webp), if there are any.
if(fs.existsSync('assets/loadout'))for(const f of fs.readdirSync('assets/loadout')){const m=/^(\d+)\.(png|webp|jpe?g)$/i.exec(f);if(m)(assets.loadout??={})[+m[1]]='data:image/'+m[2].toLowerCase().replace('jpg','jpeg')+';base64,'+b64(fs.readFileSync('assets/loadout/'+f))}
assets.flightBird=b64(fs.readFileSync('assets/flightBird.glb'))
assets.bear=b64(fs.readFileSync('assets/bear.glb'))
assets.expedition=JSON.parse(fs.readFileSync('cast/Expedition.json','utf8'))
// 2.24.5: the menu music, an original loop made for Canopy.
assets.menu=b64(fs.readFileSync('assets/menu.ogg'))
// 2.24.7: a sound bed for each PvP map, and a night layer, all made for Canopy.
for(const k of ['yard','ruins','sluice','meridian','meridian2','drydock','drydock2','night'])assets['amb_'+k]=b64(fs.readFileSync('assets/amb_'+k+'.ogg'))
// 2.27: the recorded sounds, and where each one is in its file (tools/audio/sound).
for(const k of ['steps','kit','guns','fx','maps','impacts']){assets['snd_'+k]=b64(fs.readFileSync('assets/'+k+'.ogg'));assets['snd_'+k+'_index']=JSON.parse(fs.readFileSync('assets/'+k+'.json','utf8'))}
// Photo scans for the PvP maps (real-build.cjs).
assets.real={...JSON.parse(fs.readFileSync('assets/real/index.json','utf8')),files:Object.fromEntries(fs.readdirSync('assets/real').filter(f=>!f.endsWith('.json')).map(f=>[f.replace(/\.\w+$/,''),b64(fs.readFileSync('assets/real/'+f))]))}
const code=engine+'const POSES='+JSON.stringify(poses)+';'+'const GROVE='+JSON.stringify(grove)+';const SCANS='+JSON.stringify(scans)+';'+ 'const DATA='+JSON.stringify(assets)+';\n'+['hudKit','characters/CharacterCore/core','characters/CharacterCore/CapturedStride','world','offload','fastRay','pace','impactFX','fracture','smash','models','clothFX','costume','cast','rapier.offline','characters/CharacterCore/Ragdoll','coat','wildlife','kit','field','uniform','troops','ruins','soundBank','sound','hearing','ears','cinema','grove','foliage','habitat','river','motion','radiance','buildFinish','realSurface','residue','encounter','trail','reach','contact','lodgePlan','camp','quarters','sluice','mapLevels','grandKit','meridian','drydock','laststop','duelMaps','mapSound','supplies','inventory','craftItems','handMotion','gestures','impacts','injury','options','characters/CharacterCore/survival','bindings','daylightCycle','duoLink','survival','replication','campArt','partnerMotion','traversal','mantle','itemMotion','carryMotion','forestry','ram','campcraft','stacking','placement','treeFX','goreFX','contactFX','bloodFX','wallBlood','gibs','fpRig','mocap','bodyCam','save','frontBar','lobby','rooms','townPlan','newVillages','townKit','nihonArt','nihon','residentSkin','residentDetail','nihonDress','villagers','villagerBody','performance','condition','refuge','breach','refugeNet','inspection','roll','reload','gunFinish','arsenal','gunWorks','reloadWorks','viewProps','scopeGlass','laserSight','brawl','encounterArt','plume','charges','bears','expedition','fieldcraft','stride','strideArt','characters/CharacterCore/WeaponSpring','fieldHUD','lighting','mapMood','squad','storyLobby','theatre','preview','occupation','pacificDetail','characters/CharacterCore/Navigation','meadow','theatreWorld','airframe','objectiveSite','briefing','campaign','dialogue','flightArt','runway','horizon','flight','dropzone','legendKills','legendPowers','economy','townlife','townlook','gunsmith','gunBar','loadout','campKit','warcamps','helidrop','crates','lodgeKit','lodges','skydive','expression','soldierFinish','portraits','wardrobeStory','companionArt','storyCast','jobs','encountersStory','escort','routeWeather','saw','cage','prisonCast','rescue','return','climb','boarding','score','voiceDesk','squadActors','squadPlay','ambush','ridgeKit','ridge','mangoKit','mango','knifeKills','knifeScenes','customCast','gunFeel','gunMotion','gunParts','game','deathView','duelKills','botMaps','pvpBots','gunBench','partPicker','pvp','match','minimap'].map(k=>read(k+'.js')).join('\n')
const motions=['fadeInUp','pulse','fadeInRight'].map(k=>fs.readFileSync('cast/'+k+'.css','utf8')).join('\n').replaceAll('pulse','kitPulse').replace('0, 100%, 0','0, 18px, 0').replace('100%, 0, 0','36px, 0, 0').replaceAll('1.05','1.16')
const qa=process.argv.includes('--qa')?read('liveTuning.js')+';window.LiveCanopyTest=true;window.inspectWorld=s=>eval(s)':''
if(!qa){
 for(const k of ['saw','wardrobe','transport','stairway','squadJobs','speech','captured'])if(!assets[k])throw Error('Missing release asset '+k)
 if(Object.keys(assets.score).length!==5||Object.keys(assets.speech.clips).length<315||
    Object.keys(assets.speech.lines).length<205||!assets.captured.clips?.boxing)throw Error('Incomplete Story Mode release')
 for(const r of Object.values(assets.speech.lines)){
  for(const k of [...Object.values(r.takes).flat(),...Object.values(r.parties||{})])
   if(!assets.speech.clips[k]?.frames.length)throw Error('Missing performance '+k)
 }
}
const version=require('./package.json').version
if(version!==require('./desktop/package.json').version)throw Error('Desktop and game versions differ')
const html=read('ui.html').replace('</style>',read('pack.css')+read('options.css')+read('survival.css')+read('save.css')+read('damageInfo.css')+read('fieldHUD.css')+read('fieldcraft.css')+read('breach.css')+read('theatre.css')+read('storyLobby.css')+read('briefing.css')+read('dialogue.css')+read('loadout.css')+read('gunsmith.css')+read('pvp.css')+read('gunBar.css')+read('minimap.css')+read('menus.css')+read('workbench.css')+read('hud.css')+'</style>').replace('<div id="load">',read('frontBar.html')+read('options.html')+read('pack.html')+read('save.html')+read('lobby.html')+read('breach.html')+read('theatre.html')+read('storyLobby.html')+read('briefing.html')+read('pvp.html')+'<div id="load">').replaceAll('__CANOPY_VERSION__',version).replace('/*ANIMATION*/',motions).replace('__BENCHART__',()=>b64(fs.readFileSync('art/bench.jpg'))).replace(/__BENCH_(\w+?)__/g,(_,m)=>'data:image/webp;base64,'+b64(fs.readFileSync('art/bench-'+m+'.webp'))).replace('__LOADART__',()=>b64(fs.readFileSync('art/load.jpg'))).replace('__MODEART__',()=>b64(fs.readFileSync('art/modes.jpg'))).replace('__ARENAART__',()=>b64(fs.readFileSync('art/arena.jpg'))).replace(/__MAP_(\w+?)__/g,(_,m)=>b64(fs.readFileSync('art/map-'+m+'.jpg'))).replace('FONTDATA',b64(fs.readFileSync('assets/barlow.woff2'))).replace('<script type="module">',()=>'<script>'+read('peerjs.min.js').replace(/<\/script/gi,'<\\/script')+'\n</script><script type="module">').replace('/*SCRIPT*/',()=>(code+qa).replace(/<\/script/gi,'<\\/script')).replace('/*LICENSE*/',()=>read('PEERJS-LICENSE.txt')+'\n'+read('RAPIER-LICENSE.txt')+'\n'+read('THREE-LICENSE.txt')+'\n'+read('Barlow-OFL.txt')+'\n'+read('camp-credits.md')+'\n'+read('cast-credits.md')+'\n'+read('overhaul-credits.md')+'\n'+fs.readFileSync('cast/hands/LICENSE-webxr-input-profiles.md','utf8')+'\n'+fs.readFileSync('cast/LICENSE','utf8')+'\nMicrosoft MRTK hand poses, Open, Flat, Pinch and Grab, adapted to the glove. https://github.com/microsoft/MixedRealityToolkit-Unity\n'+fs.readFileSync('cast/mrtk-license.md','utf8'))
// Parse the bundled code before replacing the playable file.
new (require('node:vm').Script)(code,{filename:'Canopy.bundle.js'})
const outArg=process.argv.find(a=>a.startsWith('--out='));const out=outArg?outArg.slice(6):'../Canopy.html';if(qa&&require('path').resolve(out)===require('path').resolve('../Canopy.html'))throw Error('Use --out for QA builds');fs.mkdirSync(require('path').dirname(out),{recursive:true});fs.writeFileSync(out,html)
console.log('Built '+(html.length/1e6).toFixed(1)+' MB')
}
main()
