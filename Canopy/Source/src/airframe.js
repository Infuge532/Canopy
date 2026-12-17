// Solid hull for the parked transport. Boxes follow the measured underside of
// Transport.glb on its wheels, so a player can duck under a wing but never
// walk through the fuselage, gear, propellers, tail or open cargo door.
// Offsets: metres from the centre line, world z, height above the strip.
const Airframe=(()=>{
 const {x:X,y:Y}=DATA.region.airfield
 // [near offset, far offset, z0, z1, low, high], mirrored on both sides
 const belly=[[.9,36.9,38.3,2.2,4],[1.36,38.3,39.5,1.84,4.5],[1.4,39.5,41,1.6,4.6],[1.42,41,43,1.4,4.6],
  [1.42,43,45,1.2,4.6],[1.42,45,47,1.05,4.6],[1.42,47,49,.9,4.5],[1.42,49,51.7,.72,4.3],
  [1.3,51.7,52.6,.85,4.1],[1.12,52.6,53.4,1,4.1],[.85,53.4,54.4,1.15,4],[.6,54.4,55.2,1.45,4],[.3,55.2,56,1.72,4],
  [.13,53.65,54.2,0,1.35],[.09,53,55.8,3,5.2]]
 const wing=[[1.35,3,43.1,47.9,1.2,1.75],[3,5,43.2,47.9,1.34,1.85],[5,6.5,43.6,47.3,1.54,1.95],
  [6.5,8.2,43.8,46.8,1.71,2.06],[8.2,10,44,46.4,1.89,2.16],[10,11.4,44.3,46.2,2.07,2.3]]
 const fittings=[[3.05,4.95,41.3,47,1.7,3.2],[3.68,4.28,42.4,43.75,0,1.8],[2.2,5.05,41.05,41.6,1.28,1.85],
  [.3,4,53.8,55.6,2.14,2.36]]
 const roofs=[]
 let steps
 function add(x0,x1,z0,z1,low,high){
  roofs.push([x0,x1,z0,z1,low])
  return TheatreWorld.box((x0+x1)/2,Y+(low+high)/2,(z0+z1)/2,x1-x0,high-low,z1-z0,0,'metal')
 }
 for(const [w,z0,z1,low,high] of belly)add(X-w,X+w,z0,z1,low,high)
 for(const [a,b,z0,z1,low,high] of [...wing,...fittings]){add(X-b,X-a,z0,z1,low,high);add(X+a,X+b,z0,z1,low,high)}
 add(X-3,X-1.35,51.2,51.62,1.2,3.2)
 // Jumping under a wing stops at the skin instead of sliding out sideways.
 function headroom(x,z,r=.26){
  if(!TheatreWorld.active||Math.abs(x-X)>12||z<36||z>57)return Infinity
  let low=Infinity
  for(const [a,b,c,d,h] of roofs)if(x>a-r&&x<b+r&&z>c-r&&z<d+r)low=Math.min(low,h)
  return Y+low
 }
 // The boarding stairs only exist during extraction.
 function stairs(on){
  if(!TheatreWorld.active||!!steps===on)return
  if(on)steps=TheatreWorld.temporary(X-2.1,Y+.6,50.53,1.6,1.2,.9)
  else{TheatreWorld.remove(steps);steps=null}
  TrailNavigation.reset()
 }
 return {headroom,stairs,roofs}
})()
