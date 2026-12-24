// 2.35: heavy sums done on a second thread, so the game never waits for them.
// Every job is a generator in `kernels`, plain numbers in and plain numbers
// out. The worker runs a job in one go. Where there is no worker the same
// generator runs here in slices, a millisecond or two a frame.
const Offload=(()=>{
 function kernels(){
  return {
   // ---------- wear on a gun (gunFinish.js): worn edges and closed-in corners,
   // per corner of every triangle. `parts` are triangle corners in the gun's frame.
   *gun({parts,min,size}){
    const unit=Math.max(size[0],size[1],size[2])/170,pad=3,[mx,my,mz]=min;let work=0
    const nx=Math.ceil(size[0]/unit)+pad*2,ny=Math.ceil(size[1]/unit)+pad*2,nz=Math.ceil(size[2]/unit)+pad*2,grid=new Uint8Array(nx*ny*nz)
    const cell=(x,y,z)=>{const i=((x-mx)/unit+pad)|0,j=((y-my)/unit+pad)|0,k=((z-mz)/unit+pad)|0;return i<0||j<0||k<0||i>=nx||j>=ny||k>=nz?-1:i+nx*(j+ny*k)}
    for(const q of parts)for(let t=0;t<q.length;t+=9){
     const ax=q[t],ay=q[t+1],az=q[t+2],bx=q[t+3]-ax,by=q[t+4]-ay,bz=q[t+5]-az,cx=q[t+6]-ax,cy=q[t+7]-ay,cz=q[t+8]-az
     const L=Math.max(Math.hypot(bx,by,bz),Math.hypot(cx,cy,cz),Math.hypot(bx-cx,by-cy,bz-cz)),s=Math.min(160,Math.ceil(L/unit*1.3)||1)
     for(let i=0;i<=s;i++)for(let j=0;j<=s-i;j++){const u=i/s,w=j/s,c=cell(ax+bx*u+cx*w,ay+by*u+cy*w,az+bz*u+cz*w);if(c>=0)grid[c]=1}
     work+=s*s+4;if(work>12000){work=0;yield}
    }
    const rays=[];for(let i=0;i<14;i++){const y=1-(i+.5)/14*.94,r=Math.sqrt(1-y*y),a=i*2.39996;rays.push([r*Math.cos(a),y,r*Math.sin(a)])}
    const out=[]
    for(const q of parts){
     const n=q.length/3,fx=new Float32Array(n*2),near=new Map(),key=i=>Math.round(q[i*3]*8e3)+','+Math.round(q[i*3+1]*8e3)+','+Math.round(q[i*3+2]*8e3),face=new Float32Array(n),seen=new Map()
     for(let t=0;t<n;t+=3){
      const a=t*3,b=a+3,c=a+6,ux=q[b]-q[a],uy=q[b+1]-q[a+1],uz=q[b+2]-q[a+2],wx=q[c]-q[a],wy=q[c+1]-q[a+1],wz=q[c+2]-q[a+2]
      let x=uy*wz-uz*wy,y=uz*wx-ux*wz,z=ux*wy-uy*wx;const A=Math.hypot(x,y,z)||1e-12,L=Math.max(Math.hypot(ux,uy,uz),Math.hypot(wx,wy,wz),Math.hypot(ux-wx,uy-wy,uz-wz))
      x/=A;y/=A;z/=A;face[t]=x;face[t+1]=y;face[t+2]=z
      const thin=A/(L||1) // how wide the strip is: bevels are narrow
      for(let i=0;i<3;i++){const k=key(t+i);let l=near.get(k);if(!l)near.set(k,l=[]);l.push(x,y,z,thin)}
      if(t%1500===0)yield
     }
     for(let t=0;t<n;t+=3){
      if(t%240===0)yield
      const x=face[t],y=face[t+1],z=face[t+2];let turn=1,mine=9,broad=0
      for(let i=0;i<3;i++){const l=near.get(key(t+i));for(let j=0;j<l.length;j+=4){const d=x*l[j]+y*l[j+1]+z*l[j+2];if(d>.05)turn=Math.min(turn,d);if(d<.985)broad=Math.max(broad,l[j+3]);if(d>.9999)mine=Math.min(mine,l[j+3])}}
      // A narrow strip that bends away from its neighbours is a worn edge.
      const edge=turn<.965&&broad>unit*1.5?Math.max(0,1-mine/(unit*1.15))*Math.min(1,(1-turn)*3.4):0
      for(let i=0;i<3;i++){
       const o=(t+i)*3,k=key(t+i)+'|'+Math.round(x*4)+Math.round(y*4)+Math.round(z*4);let shut=seen.get(k)
       if(shut===undefined){
        // A frame around the face, then rays out into the space in front of it.
        const hx=Math.abs(y)<.9?0:1,hy=Math.abs(y)<.9?1:0;let tx=hy*z,ty=-hx*z,tz=hx*y-hy*x;const T1=Math.hypot(tx,ty,tz)||1;tx/=T1;ty/=T1;tz/=T1
        const sx=y*tz-z*ty,sy=z*tx-x*tz,sz=x*ty-y*tx;let hit=0
        for(const [a,b,c] of rays){const dx=tx*a+x*b+sx*c,dy=ty*a+y*b+sy*c,dz=tz*a+z*b+sz*c
         for(let d=2.1;d<13;d+=1.35){const g=cell(q[o]+(x*1.2+dx*d)*unit,q[o+1]+(y*1.2+dy*d)*unit,q[o+2]+(z*1.2+dz*d)*unit);if(g<0)break;if(grid[g]){hit+=1-d/16;break}}}
        seen.set(k,shut=Math.min(1,Math.max(0,hit/rays.length*1.55-.1)))
       }
       fx[(t+i)*2]=edge;fx[(t+i)*2+1]=shut
      }
     }
     out.push(fx)
    }
    return out
   },
   // ---------- contact shadow of one building (buildFinish.js), as a small volume
   *room({geos,m,min,cell,dims,rays}){
    const [SX,SY,SZ]=dims,N=SX*SY*SZ,solid=new Uint8Array(N),out=new Uint8Array(N),at=(i,j,k)=>i+SX*(j+SY*k),v=new Float64Array(9);let n=0
    const len=(a,b)=>Math.hypot(v[a]-v[b],v[a+1]-v[b+1],v[a+2]-v[b+2])
    for(const p of geos)for(let t=0;t<p.length;t+=9){
     for(let i=0;i<9;i+=3){const x=p[t+i],y=p[t+i+1],z=p[t+i+2]
      for(let r=0;r<3;r++)v[i+r]=(m[r]*x+m[r+4]*y+m[r+8]*z+m[r+12]-min[r])/cell[r]+2}
     const L=Math.max(len(0,3),len(0,6),len(3,6)),s=Math.min(110,Math.ceil(L*1.4)||1)
     for(let i=0;i<=s;i++)for(let j=0;j<=s-i;j++){const a=i/s,b=j/s,c=1-a-b,x=(v[0]*c+v[3]*a+v[6]*b)|0,y=(v[1]*c+v[4]*a+v[7]*b)|0,z=(v[2]*c+v[5]*a+v[8]*b)|0;if(x>=0&&y>=0&&z>=0&&x<SX&&y<SY&&z<SZ)solid[at(x,y,z)]=1}
     n+=s*s;if(n>2500){n=0;yield}
    }
    const reach=1.5,base=0,ways=rays.map(([dx,dy,dz])=>{const x=dx/cell[0],y=dy/cell[1],z=dz/cell[2];return [x,y,z,1/Math.max(Math.abs(x),Math.abs(y),Math.abs(z))]})
    for(let k=0;k<SZ;k++)for(let j=0;j<SY;j++){
     for(let i=0;i<SX;i++){
      let open=0;const here=solid[at(i,j,k)]
      if(!here)for(let w=0;w<ways.length;w++){
       const [ax,ay,az,step]=ways[w];let free=1
       for(let d=step;d<reach;d+=step){const x=Math.round(i+ax*d),y=Math.round(j+ay*d),z=Math.round(k+az*d);if(x<0||z<0||y>=SY||x>=SX||z>=SZ)break;if(y<base||solid[at(x,y,z)]){free=d/reach;break}}
       open+=free
      }
      out[at(i,j,k)]=here?70:Math.min(255,open/rays.length*255)
     }
     yield
    }
    return out
   },
   // ---------- a box tree over the triangles of a mesh (fastRay.js). A node is
   // six bounds plus [first child or first triangle, triangle count or 0].
   *tree({p,index}){
    const n=(index?index.length:p.length/3)/3|0,mid=new Float32Array(n*3),low=new Float32Array(n*3),high=new Float32Array(n*3),order=new Uint32Array(n)
    for(let t=0;t<n;t++){order[t]=t
     for(let d=0;d<3;d++){const a=p[(index?index[t*3]:t*3)*3+d],b=p[(index?index[t*3+1]:t*3+1)*3+d],c=p[(index?index[t*3+2]:t*3+2)*3+d];low[t*3+d]=Math.min(a,b,c);high[t*3+d]=Math.max(a,b,c);mid[t*3+d]=(low[t*3+d]+high[t*3+d])/2}
     if(t%8192===0)yield
    }
    const bounds=[],links=[],stack=[[0,0,n]];bounds.length=6;links.push(0,0);let work=0
    while(stack.length){
     const [node,from,to]=stack.pop(),b=[1/0,1/0,1/0,-1/0,-1/0,-1/0],c=[1/0,1/0,1/0,-1/0,-1/0,-1/0]
     for(let i=from;i<to;i++){const t=order[i]*3;for(let d=0;d<3;d++){if(low[t+d]<b[d])b[d]=low[t+d];if(high[t+d]>b[d+3])b[d+3]=high[t+d];if(mid[t+d]<c[d])c[d]=mid[t+d];if(mid[t+d]>c[d+3])c[d+3]=mid[t+d]}}
     for(let d=0;d<6;d++)bounds[node*6+d]=b[d]
     let axis=0;for(let d=1;d<3;d++)if(c[d+3]-c[d]>c[axis+3]-c[axis])axis=d
     const cut=(c[axis]+c[axis+3])/2;let i=from,j=to-1
     if(to-from>8){while(i<=j){if(mid[order[i]*3+axis]<cut)i++;else{const t=order[i];order[i]=order[j];order[j--]=t}}}
     if(to-from<=8||i===from||i===to){
      // Too few to split, or all in one place.
      if(to-from>8){i=(from+to)>>1}else{links[node*2]=from;links[node*2+1]=to-from;continue}
     }
     const kid=links.length/2;links.push(0,0,0,0);links[node*2]=kid;links[node*2+1]=0;stack.push([kid,from,i],[kid+1,i,to])
     work+=to-from;if(work>20000){work=0;yield}
    }
    return {bounds:Float32Array.from(bounds),links:Uint32Array.from(links),order}
   },
   // ---------- a coarser index for a mesh seen from afar (pace.js). Corners in
   // the same small cell become one, per material. No new corners are made, so
   // skin weights and texture places stay right.
   *thin({p,index,groups,cell}){
    const out=[],ranges=[];let work=0
    for(const g of groups){
     const keep=new Map(),start=out.length,pick=i=>{const k=Math.round(p[i*3]/cell)+','+Math.round(p[i*3+1]/cell)+','+Math.round(p[i*3+2]/cell);let r=keep.get(k);if(r===undefined)keep.set(k,r=i);return r}
     for(let t=g[0];t<g[0]+g[1];t+=3){const a=pick(index[t]),b=pick(index[t+1]),c=pick(index[t+2]);if(a!==b&&b!==c&&a!==c)out.push(a,b,c);if(++work%2000===0)yield}
     ranges.push([start,out.length-start,g[2]])
    }
    return {index:Uint32Array.from(out),groups:ranges}
   }
  }
 }
 const waiting=new Map(),queue=[];let worker=null,tried=false,count=0,slow=null
 const buffers=o=>{const l=[];const look=v=>{if(ArrayBuffer.isView(v)){if(!l.includes(v.buffer))l.push(v.buffer)}else if(v&&typeof v==='object')Object.values(v).forEach(look)};look(o);return l}
 const finish=(id,out)=>{const j=waiting.get(id);if(!j)return;waiting.delete(id);if(out!==undefined)try{j.done(out)}catch(e){console.error(e)}}
 // Anything the worker had not finished is done here instead.
 function fail(){worker?.terminate();worker=null;for(const [id,j] of waiting)queue.push([id,j]);}
 function start(){
  tried=true
  if(typeof Worker==='undefined'||typeof document==='undefined')return
  try{
   const code='const kernels=('+kernels+')(),buffers='+buffers+';onmessage=({data:[id,kind,input]})=>{const it=kernels[kind](input);let r;do r=it.next();while(!r.done);postMessage([id,r.value],buffers(r.value))}'
   const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}))
   worker=new Worker(url);URL.revokeObjectURL(url)
   worker.onmessage=e=>finish(...e.data);worker.onerror=e=>{console.warn('Second thread stopped: '+e.message);fail()}
  }catch(e){worker=null}
 }
 // `input` must be the caller's to give away until `done` is called.
 function ask(kind,input,done){
  if(!tried)start()
  const id=++count,job={kind,input,done};waiting.set(id,job)
  if(worker)worker.postMessage([id,kind,input]);else queue.push([id,job])
  return id
 }
 // Only does anything without a worker.
 function step(budget=1.5){
  if(!queue.length&&!slow)return
  const end=performance.now()+budget
  do{
   if(!slow){const next=queue.shift();if(!next)return;slow={id:next[0],it:own[next[1].kind](next[1].input)}}
   const r=slow.it.next();if(r.done){const id=slow.id;slow=null;finish(id,r.value)}
  }while(performance.now()<end)
 }
 const own=kernels()
 // The same sums at once, for the few places that cannot wait.
 function now(kind,input){const it=own[kind](input);let r;do r=it.next();while(!r.done);return r.value}
 // The sums as a generator, for a caller that has frames of its own to fill.
 const slices=(kind,input)=>own[kind](input)
 return {ask,now,slices,step,get threaded(){if(!tried)start();return !!worker},get waiting(){return waiting.size},_fail:fail}
})()
