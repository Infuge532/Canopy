// All ten medium maps are packaged for immediate use. Stream the native
// face islands only for nearby people, with hysteresis and a hard GPU budget.
const portraitCache=[],portraitOrder=[]
let portraitClock=-1
function preparePortraitMap(tx,index){
 const tile=residentPortraits[index][0]
 tx.colorSpace=T.SRGBColorSpace
 tx.flipY=false
 tx.repeat.set(2,2);tx.offset.set(-(tile%2),-(tile>>1))
 tx.wrapS=tx.wrapT=T.ClampToEdgeWrapping
 tx.anisotropy=4
 tx.name=residentWardrobe[index][0]+' · skin'
 tx.needsUpdate=true
 return tx
}
// Several people share a scanned complexion; sun and age set them apart.
const residentTone=i=>[[1,1,1],[.93,.9,.87],[.95,.92,.89],[.86,.81,.76],[.95,.92,.88],[.98,.96,.95],[.92,.87,.82],[1,.98,.95],[1,.97,.96],[.88,.83,.77]][i]
function uniqueResidentSkin(m,index){
 const face=NihonDress.portrait[index]
 if(!maps['portrait'+face])return m.material.map
 const medium=portraitCache[index]?.medium||maps['portrait'+face].clone()
 const slot=portraitCache[index]??={
  index,medium:preparePortraitMap(medium,index),materials:[],native:null,loading:false,active:false,retry:0,d2:Infinity
 }
 // The native maps already include individual skin tone and subtle pigment
 // variation. Keep the Blender crease occlusion and game vertex colors.
 m.material.color.setRGB(...residentTone(index))
 slot.materials.push(m.material)
 m.material.map=m.material.bumpMap=slot.native||medium
 return m.material.map
}
function setPortraitTexture(slot,tx){
 slot.native=tx
 for(const m of slot.materials)m.map=m.bumpMap=tx||slot.medium
}
function updatePortraitMaps(force=false){
 if(!DATA.portraits||!portraitCache.length||(!force&&now>=portraitClock&&now-portraitClock<.19))return
 portraitClock=now
 SoldierFinish.sweep()
 const radius=[6,9,12][prefs.detail],count=[2,3,5][prefs.detail]
 portraitOrder.length=0
 for(let slot of portraitCache){
  if(!slot)continue
  slot.d2=villagers[slot.index].root.position.distanceToSquared(camera.position)
  slot.rank=slot.d2*(slot.active?.78:1)
  if(slot.d2<(radius+(slot.active?3.2:0))**2)portraitOrder.push(slot)
  slot.active=false
 }
 portraitOrder.sort((a,b)=>a.rank-b.rank)
 for(let i=0;i<Math.min(count,portraitOrder.length);i++)portraitOrder[i].active=true
 for(let slot of portraitCache){
  if(!slot)continue
  if(!slot.active&&slot.native){
   const old=slot.native
   setPortraitTexture(slot,null);old.dispose()
  }
  if(!slot.active||slot.loading||slot.native||slot.retry>now)continue
  slot.loading=true
  texLoader.load('data:image/jpeg;base64,'+DATA.portraits[NihonDress.portrait[slot.index]],tx=>{
   slot.loading=false
   if(!slot.active){tx.dispose();return}
   setPortraitTexture(slot,preparePortraitMap(tx,slot.index))
  },undefined,()=>{slot.loading=false;slot.retry=now+15})
 }
}

// Import the independent 60 Hz expression curves saved in Residents.blend.
// Keep one shared skeleton library. Resolve names after sculptResident folds
// the static identity shapes into each mesh. Morph order differs by layer.
function residentPersonality(takes,id,figure){
 const set=DATA.personalExpressions,person=set?.cast?.[id]
 if(!person||figure.getObjectByName('Resident')?.userData.identity!==person.name)return takes
 return takes.map(take=>{
  const encoded=person[take.name]
  if(!encoded||!take.face)return take
  const raw=atob(encoded),cols=set.channels.length,count=raw.length/(2*cols)
  if(!Number.isInteger(count)||count<2||set.fps!==60)throw Error('Invalid performance for '+person.name)
  const bytes=new Uint8Array(raw.length)
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)
  const data=new DataView(bytes.buffer)
  const times=Float32Array.from({length:count},(_,i)=>i/set.fps)
  const tracks=take.face.tracks.map(track=>{
   const o=figure.getObjectByName(track.name.split('.')[0])
   const dict=o?.morphTargetDictionary
   if(!dict)return track
   const fields=Object.keys(dict).sort((a,b)=>dict[a]-dict[b]).map(k=>set.channels.indexOf(k))
   if(fields.length!==track.getValueSize()||fields.some(n=>n<0))return track
   const values=new Float32Array(count*fields.length)
   for(let f=0,i=0;f<count;f++)for(const k of fields)values[i++]=data.getUint16(2*(f*cols+k),true)/65535
   return new T.NumberKeyframeTrack(track.name,times,values)
  })
  return {...take,face:new T.AnimationClip(take.name+' · '+person.name,times[count-1],tracks)}
 })
}
