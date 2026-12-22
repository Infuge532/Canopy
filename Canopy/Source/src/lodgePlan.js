// The lodges out in the jungle: where each one stands, which way it faces, what
// kind of building it is and whether there is something dug out underneath it.
// Spots were scattered at random over the island (dry, not too steep, clear of
// roads, named places, villages and bandit camps) and then fixed here, so both players in Duo get the same map.
// x, z, heading, flat radius, form, name, [cellar, what hides the hatch, vault]
const lodgeRows=[
 [-1297.7,126.3,3.08,10,'barn',"Smuggler's Barn",'smuggler','crates',1],
 [-1226.9,-3,4.19,10,'cabin',"Widow's Cabin",'armory','rug',1],
 [-1040.2,127.8,0.93,10,'long',"The Longhouse",'smuggler','bed',1],
 [-1400.4,-262.5,0.41,10,'block',"Blockhouse Nine",'radio','crates',1],
 [-1419.8,33.8,4.7,10,'ruin',"Sunken Chapel",'shrine','crates',1],
 [-1352,150.9,2.37,6.3,'ruin',"Broken Wall",'shrine','crates',0],
 [-1157.9,312.7,3.13,6.3,'cabin',"Brewer's Cabin",'still','bed',0],
 [-1395.7,305.1,6.05,6.3,'cabin',"Radio Man's Cabin",'radio','rug',0],
 [-969.9,-2.2,5.86,6.3,'long',"Prospector's Hall",'mine','rug',0],
 [-1469,171.9,2.79,6.3,'block',"Pillbox Echo",'armory','crates',0],
 [-987.2,-51.5,4.8,6.3,'barn',"Old Copper Barn",'still','crates',0],
 [-1320.8,-7.9,5.61,6.3,'cabin',"Trapper's Cabin"],
 [-1198.9,-40.4,3.01,6.3,'long',"Weaver's Longhouse"],
 [-901,138.7,4.1,6.3,'barn',"Buffalo Barn"],
 [-1138.1,-155,0.1,6.3,'ruin',"Roofless House"],
 [-1217,140.1,4.24,6.3,'cabin',"Ranger's Cabin"],
 [-1058.2,-111.5,1.1,6.3,'block',"Pillbox Delta"],
 [-1186.3,-122.3,6.06,6.3,'long',"Fisher's Longhouse"],
 [-1135.2,-302.7,4.79,6.3,'ruin',"Vine Ruin"],
 [-1261.8,-217.1,2.56,6.3,'barn',"Rubber Barn"],
 [-1352.3,-254.8,1,6.3,'cabin',"Carver's Cabin"],
 [-1088.8,-47.7,3.41,6.3,'long',"Drying House"],
 [-1295.9,316.4,6.17,6,'stilt',"Heron Stilts"],
 [-1330,270.1,0.28,5,'shack',"Tin Shack"],
 [-1232.4,212.2,2.28,5,'round',"Round House"],
 [-1253.1,43.3,0.3,5,'aframe',"Steep Lodge"],
 [-1170,159.9,1.33,6,'stilt',"Crane Stilts"],
 [-1088.6,-266.2,5.81,5,'round',"Basket Hut"],
 [-1058.7,-234.9,5.67,5,'aframe',"Pitch Lodge"],
 [-1496.2,-88,1.06,5,'shack',"Scrap Shack"],
 [-1165.2,41.4,0.86,5,'round',"Honey Hut"],
 [-979.4,122.8,1.5,6,'stilt',"Monsoon Stilts"],
 [-939.8,134.6,3.71,5,'aframe',"Tall Roof"],
 [-936.8,-197.8,6.04,5,'shack',"Leaning Shack"],
 [-1375.7,78.8,0.68,6,'stilt',"Egret Stilts"],
 [-878.5,-47.7,0.29,5,'round',"Drum Hut"],
 [-1096.3,280.2,3.39,5,'shack',"Rust Shack"],
 [-1134.7,-195.7,3.01,5,'aframe',"Needle Lodge"],
 [-1402.5,274.5,6.25,6,'stilt',"Mudlark Stilts"],
 [-1206.2,-219.2,2.8,5,'aframe',"Arrow Lodge"],
 [-921.1,-42.8,6.27,5,'round',"Kettle Hut"],
 [-1523.9,86.9,0.22,5,'shack',"Patchwork Shack"],
 [-1258.1,-273.2,6.1,6,'stilt',"Kingfisher Stilts"],
 [-1273.5,-15.4,3.36,5,'aframe',"Thorn Lodge"]
]
// Width, depth, porch and floor height of each form, front towards +z.
const LODGE_FORMS={
 cabin:{w:6.6,d:5.6,porch:1.7,raise:0},long:{w:10,d:5.4,porch:0,raise:0},barn:{w:7.6,d:7,porch:0,raise:0},
 block:{w:6.6,d:5.6,porch:0,raise:0},ruin:{w:7,d:6.2,porch:0,raise:0},stilt:{w:5.6,d:5,porch:1.5,raise:1.15},
 shack:{w:4.6,d:4,porch:0,raise:0},round:{w:6,d:6,porch:0,raise:0},aframe:{w:5.6,d:6.4,porch:1.1,raise:0}}
const lodgeSites=lodgeRows.map(([x,z,a,flat,form,name,cellar,cover,vault],n)=>{
 const F=LODGE_FORMS[form],c={x,z,a,flat,form,name,n,h:0,fl:0,lodge:true,...F,cos:cos(a),sin:sin(a),kind:['home','store','shelter','office'][n%4],guarded:[12,17,27,32,39].includes(n)}
 if(cellar){
  const z0=-F.d/2+.24,z1=z0+1.15
  c.cellar={kind:cellar,cover,vault:!!vault,open:false,x0:-2.2,x1:.5,end:1.4,z0,z1,zf:F.d/2-.3,D:2.9,
   rooms:[[-3,3.1,z1+.1,F.d/2-.3],[1.4,3.1,z0,z1+.2],...(vault?[[3,5.6,.1,1.6],[5.5,9,-1.7,2.6]]:[])]}
 }
 c.entry=lodgeWorld(c,0,F.d/2+F.porch+(F.raise?2.6:1.4))
 return c
})
const lodgeCellars=lodgeSites.filter(c=>c.cellar)
function lodgeWorld(c,u,w){return {x:c.x+u*c.cos+w*c.sin,z:c.z-u*c.sin+w*c.cos}}
function lodgeLocal(c,x,z){const dx=x-c.x,dz=z-c.z;return [dx*c.cos-dz*c.sin,dx*c.sin+dz*c.cos]}
function lodgeInside(c,x,z,pad=0){
 const [u,w]=lodgeLocal(c,x,z)
 if(c.form==='round')return hypot(u,w)<3.2+pad
 return abs(u)<c.w/2+.04+pad&&w>-c.d/2-.04-pad&&w<c.d/2+c.porch+.04+pad
}
// Everything below the floor. `feet` tells the two levels apart, the same way
// the trench bridges do it. Callers that know no height get the level the
// player is on.
const LodgeLand=(()=>{
 let view=null
 const inRoom=(q,u,w)=>q.rooms.some(r=>u>=r[0]&&u<=r[1]&&w>=r[2]&&w<=r[3])
 const strip=(q,u,w)=>u>=q.x0&&u<=q.end&&w>=q.z0-.05&&w<=q.z1+.05
 const ramp=(c,u)=>c.fl-c.cellar.D*clamp((u-c.cellar.x0)/(c.cellar.end-c.cellar.x0))
 const near=(c,x,z)=>abs(x-c.x)<10.5&&abs(z-c.z)<10.5
 function cellarAt(x,z){for(const c of lodgeCellars)if(near(c,x,z))return c}
 function floor(x,z,feet){
  const c=cellarAt(x,z);if(!c)return
  const q=c.cellar,[u,w]=lodgeLocal(c,x,z)
  if(feet===undefined||feet===-Infinity)feet=view===c?c.fl-q.D:Infinity
  if(strip(q,u,w)){
   if(u<=q.x1&&(q.open||feet<c.fl-1))return ramp(c,u)
   if(feet<c.fl-1)return ramp(c,u)
  }
  if(feet<c.fl-q.D+1.35&&inRoom(q,u,w))return c.fl-q.D
 }
 function site(x,y,z){
  const c=cellarAt(x,z);if(!c||y>c.fl-.05||y<c.fl-c.cellar.D-.4)return
  const q=c.cellar,[u,w]=lodgeLocal(c,x,z)
  if(strip(q,u,w)&&(u<=q.x1?q.open||y<c.fl-.5:y<c.fl-.4)||inRoom(q,u,w)&&y<c.fl-.4)return c
 }
 const hollow=(x,y,z)=>!!site(x,y,z)
 // Below ground in a cellar, or far enough down the stairs.
 function under(p){const c=site(p.x,p.y+.1,p.z);return c&&p.y<c.fl-.75?c:null}
 // A floor between two levels stops sight and shots, except through an open hatch.
 function split(o,d,limit){
  if(abs(d.y)<1e-5)return limit
  for(const c of lodgeCellars){
   if(!near(c,o.x,o.z)&&hypot(c.x-o.x,c.z-o.z)>limit+11)continue
   const t=(c.fl-.2-o.y)/d.y
   if(t<=0||t>=limit)continue
   const [u,w]=lodgeLocal(c,o.x+d.x*t,o.z+d.z*t),q=c.cellar
   if(q.open&&u>=q.x0&&u<=q.x1&&w>=q.z0&&w<=q.z1)continue
   if(abs(u)<c.w/2&&abs(w)<c.d/2||inRoom(q,u,w))limit=t
  }
  return limit
 }
 // Leave a hole in the ground mesh under each hatch. The floor covers the edge.
 function carve(g,cx,cz){
  for(const c of lodgeCellars){
   if(abs(c.x-cx)>17||abs(c.z-cz)>17)continue
   const q=c.cellar,p=g.attributes.position,old=g.index.array,keep=[]
   for(let i=0;i<old.length;i+=3){
    let a=1e9,b=-1e9,e=1e9,f=-1e9
    for(let k=0;k<3;k++){const j=old[i+k],[u,w]=lodgeLocal(c,p.getX(j)+cx,p.getZ(j)+cz);a=min(a,u);b=max(b,u);e=min(e,w);f=max(f,w)}
    if(b>q.x0-.04&&a<q.x1+.04&&f>q.z0-.04&&e<q.z1+.04)continue
    keep.push(old[i],old[i+1],old[i+2])
   }
   if(keep.length<old.length)g.setIndex(keep)
  }
  return g
 }
 return {floor,hollow,under,split,carve,ramp,look(p){view=p?under(p):null;return view},get view(){return view}}
})()
// The floor you stand on inside, the porch, and the steps up to a raised one.
function lodgeDeck(c,x,z){
 if(lodgeInside(c,x,z))return c.fl
 if(!c.raise)return
 const [u,w]=lodgeLocal(c,x,z),s=w-c.d/2-c.porch
 if(abs(u)<.85&&s>=0&&s<1.9)return c.fl-(c.raise+.14)*clamp(s/1.85)
}
