// 2.26: floors for the big PvP maps, which have places one above another. A map
// lists its surfaces; each covers a box (u0,u1,w0,w1) at a height, or slopes from
// h to h2 along `ax`. Surfaces are written once and laid at both ends of the map.
//  at(u,w,feet)  the highest one a person with their feet there stands on
//  all(u,w)      every height at a spot, lowest first (the bots' walking grid)
const mapLevels=list=>{
 const S=[]
 for(const s of list){S.push(s);if(!s.once)S.push({...s,w0:-s.w1,w1:-s.w0,h:s.ax==='w'?s.h2:s.h,h2:s.ax==='w'?s.h:s.h2,cut:s.cut&&((u,w)=>s.cut(u,-w))})}
 const over=(s,u,w)=>u>=s.u0&&u<=s.u1&&w>=s.w0&&w<=s.w1&&!s.cut?.(u,w)
 const height=(s,u,w)=>s.ax==='w'?s.h+(s.h2-s.h)*(w-s.w0)/(s.w1-s.w0):s.ax==='u'?s.h+(s.h2-s.h)*(u-s.u0)/(s.u1-s.u0):s.h
 // Steps up to this much are walked; anything higher is overhead.
 const STEP=.42
 function at(u,w,feet=-Infinity){
  let best=-Infinity,low=Infinity
  for(const s of S)if(over(s,u,w)){const h=height(s,u,w);if(h<=feet+STEP&&h>best)best=h;if(h<low)low=h}
  return best>-Infinity?best:low<Infinity?low:0
 }
 function all(u,w){
  const out=[];for(const s of S)if(over(s,u,w))out.push(height(s,u,w))
  out.sort((a,b)=>a-b);return out.filter((h,i)=>!i||h-out[i-1]>.05)
 }
 return {at,all,list:S}
}
