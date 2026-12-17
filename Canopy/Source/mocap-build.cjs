// Convert the CC0 Quaternius Universal Animation Library 2 (cache/UAL2.fbx) into a
// compact, skeleton-independent clip set: cast/mocap.json. The default build embeds
// that JSON as DATA.mocap; src/mocap.js retargets it onto the soldier at load time.
//
// Run once after changing the clip list (needs the full archive's cache/UAL2.fbx and
// three@0.170.0 from npm, for example in cache/ext/animation):
//   node mocap-build.cjs [path/to/UAL2.fbx] [path/to/node_modules/three]
//
// Each frame stores, per mapped bone, the world-space rotation relative to the source
// rest pose (int16 quaternions) and the pelvis displacement in millimetres. Rotations
// are converted from the source's Z-up, -Y-forward frame into Y-up, +Z-forward.
const fs=require('fs'),path=require('path'),{pathToFileURL}=require('url')
process.chdir(__dirname)
const fbxPath=process.argv[2]||'cache/UAL2.fbx'
const threeDir=process.argv[3]||'cache/ext/animation/node_modules/three'
// Clips to keep, with the in-game names they will use.
const CLIPS={NinjaJump_Start:'ual_jump_start',NinjaJump_Land:'ual_jump_land',ClimbUp_1m:'ual_climb',Hit_Knockback:'ual_knockback',
LayToIdle:'ual_get_up',Walk_Carry_Loop:'ual_carry_walk',TreeChopping_Loop:'ual_chop',Consume:'ual_consume',Chest_Open:'ual_loot',
Farm_PlantSeed:'ual_kneel_work',OverhandThrow:'ual_throw',Slide_Start:'ual_slide_start',Slide_Loop:'ual_slide_loop',Slide_Exit:'ual_slide_exit'}
// Target (Mixamo-style soldier) bone -> source bone, in parent-before-child order.
const MAP=[['Hips','pelvis','spine_01'],['Spine','spine_01','spine_02'],['Spine1','spine_02','spine_03'],['Spine2','spine_03','neck_01'],['Neck','neck_01','Head'],['Head','Head',null]]
for(const [S,s] of [['Left','l'],['Right','r']]){
 MAP.push([S+'Shoulder','clavicle_'+s,'upperarm_'+s],[S+'Arm','upperarm_'+s,'lowerarm_'+s],[S+'ForeArm','lowerarm_'+s,'hand_'+s],[S+'Hand','hand_'+s,'middle_01_'+s])
 for(const [F,f] of [['Thumb','thumb'],['Index','index'],['Middle','middle'],['Ring','ring'],['Pinky','pinky']])
  for(let k=1;k<=3;k++)MAP.push([S+'Hand'+F+k,f+'_0'+k+'_'+s,k<3?f+'_0'+(k+1)+'_'+s:f+'_04_leaf_'+s])
 MAP.push([S+'UpLeg','thigh_'+s,'calf_'+s],[S+'Leg','calf_'+s,'foot_'+s],[S+'Foot','foot_'+s,'ball_'+s],[S+'ToeBase','ball_'+s,'ball_leaf_'+s])
}
;(async()=>{
const THREE=await import(pathToFileURL(path.resolve(threeDir,'build/three.module.js')).href)
const {FBXLoader}=await import(pathToFileURL(path.resolve(threeDir,'examples/jsm/loaders/FBXLoader.js')).href)
const warn=console.warn;console.warn=()=>{}
const buf=fs.readFileSync(fbxPath),obj=new FBXLoader().parse(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength),'')
console.warn=warn
const {Vector3:V,Quaternion:Q,Matrix4:M}=THREE
const bone=n=>{const b=obj.getObjectByName(n);if(!b)throw Error('Missing bone '+n);return b}
// Source frame: Z up, toes toward -Y, character left toward +X. G maps it to Y up, +Z forward.
const G=new Q().setFromRotationMatrix(new M().makeBasis(new V(1,0,0),new V(0,0,-1),new V(0,1,0)).invert())
const Gi=G.clone().invert()
obj.updateMatrixWorld(true)
const wq=b=>b.getWorldQuaternion(new Q()),wp=b=>b.getWorldPosition(new V())
const rest=MAP.map(([t,s,c])=>({q:wq(bone(s)),p:wp(bone(s)),dir:c?wp(bone(c)).sub(wp(bone(s))).applyQuaternion(G).normalize():null}))
const pelvisRest=wp(bone('pelvis')),ankle=wp(bone('foot_l')).z
const mixer=new THREE.AnimationMixer(obj),out={source:'Quaternius Universal Animation Library 2 (CC0)',fps:30,bones:MAP.map(m=>m[0]),parents:MAP.map(m=>m[2]?MAP.findIndex(n=>n[1]===m[2]):-1),
 dirs:rest.map(r=>r.dir?r.dir.toArray().map(v=>+v.toFixed(4)):null),hipHeight:+(pelvisRest.z-ankle).toFixed(4),clips:{}}
out.parents=MAP.map(m=>m[0]) // replaced below with real parents for clarity
for(const [src,name] of Object.entries(CLIPS)){
 const clip=obj.animations.find(a=>a.name.split('|').pop()===src)
 if(!clip){console.log('Missing clip',src);continue}
 mixer.stopAllAction();mixer.uncacheClip(clip)
 const act=mixer.clipAction(clip);act.reset().play()
 const frames=Math.max(2,Math.round(clip.duration*30)+1),q=new Int16Array(frames*MAP.length*4),p=new Int16Array(frames*3)
 for(let f=0;f<frames;f++){
  mixer.setTime(Math.min(f/30,clip.duration-1e-5));obj.updateMatrixWorld(true)
  MAP.forEach(([t,s],i)=>{
   // Delta from the source rest in the converted frame: G * S_pose * S_rest^-1 * G^-1
   const d=G.clone().multiply(wq(bone(s))).multiply(rest[i].q.clone().invert()).multiply(Gi).normalize()
   if(d.w<0){d.x=-d.x;d.y=-d.y;d.z=-d.z;d.w=-d.w}
   const k=(f*MAP.length+i)*4;q[k]=Math.round(d.x*32767);q[k+1]=Math.round(d.y*32767);q[k+2]=Math.round(d.z*32767);q[k+3]=Math.round(d.w*32767)
  })
  const disp=wp(bone('pelvis')).sub(pelvisRest).applyQuaternion(G)
  for(let c=0;c<3;c++)p[f*3+c]=Math.max(-32767,Math.min(32767,Math.round(disp.getComponent(c)*1000)))
 }
 const b64=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength).toString('base64')
 out.clips[name]={frames,duration:+clip.duration.toFixed(4),q:b64(q),p:b64(p)}
 console.log(name,'<-',src,frames,'frames')
}
// Parent index of each mapped bone within the target list (by target hierarchy names).
const tparent={Hips:null,Spine:'Hips',Spine1:'Spine',Spine2:'Spine1',Neck:'Spine2',Head:'Neck'}
for(const S of ['Left','Right']){
 Object.assign(tparent,{[S+'Shoulder']:'Spine2',[S+'Arm']:S+'Shoulder',[S+'ForeArm']:S+'Arm',[S+'Hand']:S+'ForeArm',[S+'UpLeg']:'Hips',[S+'Leg']:S+'UpLeg',[S+'Foot']:S+'Leg',[S+'ToeBase']:S+'Foot'})
 for(const F of ['Thumb','Index','Middle','Ring','Pinky'])for(let k=1;k<=3;k++)tparent[S+'Hand'+F+k]=k>1?S+'Hand'+F+(k-1):S+'Hand'
}
out.parents=out.bones.map(b=>tparent[b]?out.bones.indexOf(tparent[b]):-1)
// The bone each direction was measured towards, so the runtime can measure the same span on the target.
out.ends=MAP.map(([t,s,c])=>c?(MAP.find(m=>m[1]===c)?.[0]||(t.includes('Hand')&&t.match(/[0-9]$/)?t.replace(/3$/,'4'):t==='LeftToeBase'?'LeftToe_End':t==='RightToeBase'?'RightToe_End':null)):null)
fs.writeFileSync('cast/mocap.json',JSON.stringify(out))
console.log('Wrote cast/mocap.json',(fs.statSync('cast/mocap.json').size/1024).toFixed(0),'KB')
})()
