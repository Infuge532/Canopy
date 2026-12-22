// Makes the sound beds of the two big maps from nothing but maths: no samples.
// node ambience-build.cjs -> assets/amb_meridian.ogg, assets/amb_drydock.ogg
const fs=require('fs'),{execFileSync}=require('child_process')
const SR=44100,LEN=32,N=SR*LEN,TAU=Math.PI*2
let seed=9176;const rnd=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
const bed=()=>[new Float32Array(N),new Float32Array(N)]
// Filtered noise that joins up with itself: the tail is faded into the head.
function noise(out,{low,high,gain,swell=0,rate=.1,pan=0}){
 for(const c of [0,1]){const X=SR*2,buf=new Float32Array(N+X);let a=0,b=0;const kl=1-Math.exp(-TAU*high/SR),kh=1-Math.exp(-TAU*low/SR);for(let i=0;i<N+X;i++){const w=rnd()*2-1;a+=kl*(w-a);b+=kh*(a-b);buf[i]=a-b}
  const turns=Math.max(1,Math.round(rate*LEN)),ph=rnd()*TAU*.2+c*.5;for(let i=0;i<N;i++){const t=i/N,m=i<X?buf[i]*Math.sqrt(i/X)+buf[N+i]*Math.sqrt(1-i/X):buf[i],s=1-swell+swell*(.5+.5*Math.sin(TAU*turns*t+ph))*(.6+.4*Math.sin(TAU*(turns+2)*t+1+ph));out[c][i]+=m*gain*s*(1+(c?1:-1)*pan)}}}
// One struck or blown sound, wrapped round the end, with a few echoes.
function sound(out,at,len,pan,gain,f,echoes=[[0,1]]){const n=Math.floor(len*SR),s=new Float32Array(n);for(let i=0;i<n;i++)s[i]=f(i/SR,i/n);for(const [d,g] of echoes){const p=Math.max(-1,Math.min(1,pan+(d?rnd()-.5:0))),L=Math.sqrt((1-p)/2),R=Math.sqrt((1+p)/2),o=Math.floor((at+d)*SR);for(let i=0;i<n;i++){const k=(o+i)%N;out[0][k]+=s[i]*gain*g*L;out[1][k]+=s[i]*gain*g*R}}}
const HALL=[[0,1],[.043,.42],[.079,.34],[.121,.26],[.187,.2],[.264,.14],[.371,.09],[.52,.05]],OPEN=[[0,1],[.11,.3],[.23,.16],[.41,.08]]
const drip=(o,t,g,e)=>{const f=900+rnd()*1500,k=5+rnd()*4;sound(o,t,.16,rnd()*1.6-.8,g,x=>Math.sin(TAU*(f*x+f*k*x*x*.5))*Math.exp(-x*46),e)}
const groan=(o,t,g,f,e)=>{const l=2+rnd()*1.8,b=rnd()*6;sound(o,t,l,rnd()*1.4-.7,g,(x,v)=>{const w=f*(1+.06*Math.sin(x*2.1+b)+.02*Math.sin(x*11));return Math.sin(Math.PI*v)**1.6*(Math.sin(TAU*w*x)+.5*Math.sin(TAU*w*2.02*x+1)+.32*Math.sin(TAU*w*3.1*x)+.2*Math.sin(TAU*w*4.7*x))*(.7+.3*Math.sin(TAU*(17+b)*x))},e)}
const clank=(o,t,g,f,e)=>sound(o,t,1.6,rnd()*1.4-.7,g,x=>[1,2.76,5.4,8.93].reduce((s,k,i)=>s+Math.sin(TAU*f*k*x+i)*Math.exp(-x*(3.2+i*3.6))/(1+i),0)*Math.min(1,x*900),e)
const bird=(o,t,g,f)=>{const p=rnd()*1.6-.8,n=2+(rnd()*4|0);for(let i=0;i<n;i++)sound(o,t+i*.19,.14,p,g,(x,v)=>Math.sin(TAU*(f*x+900*Math.sin(v*5+i)*x*.5))*Math.sin(Math.PI*v)**2,HALL.slice(0,5))}
function save(name,o){let top=0,sum=0;for(const c of o)for(const v of c){top=Math.max(top,Math.abs(v));sum+=v*v}const rms=Math.sqrt(sum/N/2),k=10**(-17/20)/rms,b=Buffer.alloc(44+N*4);b.write('RIFF',0);b.writeUInt32LE(36+N*4,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(2,22);b.writeUInt32LE(SR,24);b.writeUInt32LE(SR*4,28);b.writeUInt16LE(4,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(N*4,40);for(let i=0;i<N;i++)for(const c of [0,1])b.writeInt16LE(Math.round(32767*.7*Math.tanh(o[c][i]*k/.7)),44+i*4+c*2)
 const w=`Checks/amb_${name}.wav`;fs.mkdirSync('Checks',{recursive:true});fs.writeFileSync(w,b);execFileSync('ffmpeg',['-loglevel','error','-y','-i',w,'-c:a','libopus','-b:a','64k','-ar','48000',`assets/amb_${name}.ogg`]);console.log(name,'rms',rms.toFixed(4),'peak',top.toFixed(3),fs.statSync(`assets/amb_${name}.ogg`).size)}
{ // The hotel: wind in the broken roof, slow drips in a stone hall, wood settling, birds outside.
 const o=bed();noise(o,{low:90,high:420,gain:.5,swell:.6,rate:.09});noise(o,{low:900,high:2600,gain:.055,swell:.75,rate:.13});noise(o,{low:3500,high:7500,gain:.03,swell:.5,rate:.06})
 for(let i=0;i<34;i++)drip(o,rnd()*LEN,.035+.05*rnd(),HALL);for(const t of [4.2,17.8,26.1])groan(o,t,.018,120+rnd()*70,HALL);for(const t of [2.1,7.7,11.3,15.2,20.6,24.4,29.5])bird(o,t+rnd(),.012+.012*rnd(),2300+rnd()*1500)
 save('meridian',o)}
{ // The dock: hull plates working in the wind, water running below, far iron, a mooring rope.
 const o=bed();noise(o,{low:38,high:150,gain:1,swell:.4,rate:.06});noise(o,{low:250,high:900,gain:.17,swell:.7,rate:.11});noise(o,{low:2200,high:5200,gain:.028,swell:.4,rate:.2})
 for(let i=0;i<22;i++)drip(o,rnd()*LEN,.03+.04*rnd(),HALL);for(const [t,f] of [[2.5,58],[10.8,74],[18.1,49],[25.7,66]])groan(o,t,.06,f,HALL);for(const [t,f] of [[6.3,310],[6.75,322],[14.4,210],[21.9,380],[29.2,265]])clank(o,t,.022,f,OPEN)
 save('drydock',o)}
