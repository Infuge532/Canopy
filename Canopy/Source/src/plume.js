// Layered optical depth from the two halves of the Blender plume.
// Blend neighbouring frames, including the slow tail of the simulation.
const plumeWave={value:new T.Vector4()},scorchPatch=[]
let lastWave=null,scorchCursor=0,plumeMarking
function thermalBand(parent,layer){
 const texture=maps['thermal'+layer]
 texture.wrapS=texture.wrapT=T.ClampToEdgeWrapping
 texture.generateMipmaps=false;texture.minFilter=T.LinearFilter
 const blend={value:new T.Vector3()}
 const m=flat(0xffffff,{map:texture,depthWrite:false,transparent:true})
 m.customProgramCacheKey=()=> 'thermal_depth_0'
 m.onBeforeCompile=shader=>{
  shader.uniforms.thermalFrame=blend
  shader.fragmentShader='uniform vec3 thermalFrame;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
    vec2 cellUV=clamp(vMapUv,.009,.991);
    vec2 offA=vec2(mod(thermalFrame.x,8.),5.-floor(thermalFrame.x/8.));
    vec2 offB=vec2(mod(thermalFrame.y,8.),5.-floor(thermalFrame.y/8.));
    vec4 a=texture2D(map,(offA+cellUV)/vec2(8.,6.));
    vec4 b=texture2D(map,(offB+cellUV)/vec2(8.,6.));
    float k=thermalFrame.z;
    float density=mix(a.a,b.a,k);
    vec3 scattered=mix(a.rgb*a.a,b.rgb*b.a,k)/max(.0001,density);
    scattered*=1.+1.1*smoothstep(.43,.96,scattered.r);
    diffuseColor*=vec4(scattered,density);
  `)
 }
 const o=mesh(parent,new T.PlaneGeometry(5.5,5.5),m)
 o.renderOrder=layer?2:3
 return {o,blend,layer}
}
function placeThermal(a){
 const frames=DATA.plumeData.frames,f=a.t*DATA.plumeData.fps
 let i=0
 while(i<frames.length-2&&f>frames[i+1])i++
 const k=clamp((f-frames[i])/(frames[i+1]-frames[i]))
 const p=a.root.position,u=Math.atan2(camera.position.x-p.x,camera.position.z-p.z)
 for(const {o,blend,layer} of a.bands){
  blend.value.set(i,i+1,k)
  let v=u-a.root.rotation.y,z=layer?-.32:.32
  o.rotation.y=v;o.position.set(z*sin(v),1.8,z*cos(v))
  o.material.opacity=1-smooth((a.t-2.04)/.6)
 }
 if(lastWave===a){
  plumeWave.value.set(p.x,p.z,9*a.t,1-smooth(a.t/.66))
 }
}
function trailScorch(p){
 if(p.y<.06||abs(p.y-solidY(p.x,p.z))>1.16)return
 if(!plumeMarking)plumeMarking=plumeMap()
 if(scorchPatch.length<8){
  const o=mesh(scene,new T.PlaneGeometry(3.65,3.65,9,9).rotateX(-PI/2),flat(0x211711,{map:plumeMarking,opacity:.81,transparent:true,polygonOffset:true,polygonOffsetFactor:-2,depthWrite:false}))
  scorchPatch.push(o)
 }
 const o=scorchPatch[scorchCursor++%scorchPatch.length],v=o.geometry.attributes.position
 const y=solidY(p.x,p.z)
 o.position.set(p.x,y,p.z);o.visible=true;o.age=0
 for(let j=0;j<v.count;j++)v.setY(j,clamp(solidY(p.x+v.getX(j),p.z+v.getZ(j))-y,-.25,.25)+.018)
 v.needsUpdate=true
}
function afterSound(distance){
 if(!audio||!muffle||distance>=9)return
 let t=audio.currentTime,gain=1-smooth(distance/9)
 let sweep=muffle.frequency
 sweep.cancelScheduledValues(t)
 sweep.setValueAtTime(19000,t)
 sweep.exponentialRampToValueAtTime(1800+2400*(1-gain),t+.14)
 sweep.exponentialRampToValueAtTime(19000,t+.48+1.18*gain)
 tone(2340,2280,.022*gain,1.03*gain+.17,.09)
 // Close enough to hurt your ears: they ring on for a few seconds.
 if(gain>.35){tone(3780,3740,.02*gain,2.6*gain+.6,.12,-.2);tone(4110,4090,.013*gain,3.4*gain+.4,.2,.25)}
}
