// The two settlements, laid out by hand. Every position is in metres from the
// village centre, +u east and +v south. Angles turn a building's front, which
// faces south at zero. Terrain, plants, the maps, the buildings and the street
// furniture all read this one plan.
const townSize=29
const townPlans=[
 {// Mankatsuji: a market town on a through road with a tree-shaded square.
  plaza:[1,1.2,6.1],
  roads:[
   [1.5,[-40,-1.5],[-28,-3],[-20,-5.6],[-10,-5.2],[0,-5.2],[10,-6.8],[20,-5.9],[28,-7],[40,-5.5]],
   [.8,[-24,-4.5],[-26.6,3],[-25.6,12],[-19,18.4],[-9.5,19.4],[1,20],[10.5,20],[20,18.5],[26,12],[26.8,3],[24.5,-6]],
   [.9,[1,5],[1.4,13],[1,20]],[.6,[-20,-8],[-20,-5]],[.9,[-6,-9.4],[-6,-5]],[.7,[4.3,-10],[4,-5.5]],[.7,[14,-11.6],[14,-6.5]],[.6,[23,-8.6],[23,-6]]],
  sites:[
   {name:'Mochi Shop',type:'shop',goods:'bread',u:-13.8,v:.6,a:PI,w:6.4,d:5.2,tall:1,wall:'tsuchi',roof:'kawara',sign:'mochi',chimney:1},
   {name:'General Store',type:'shop',goods:'general',u:-20.9,v:1.2,a:PI+.1,w:6,d:5.2,wall:'shikkui',roof:'kawara',tall:1,low:'yakisugi',sign:'general'},
   {name:'Tsujino Ryokan',type:'inn',goods:'tavern',u:4.3,v:-14.7,a:0,w:7.5,d:6.2,wall:'shikkui',roof:'kawara',sign:'inn'},
   {name:'Forge',type:'forge',u:14.6,v:1.4,a:PI,w:6.4,d:4.9,roof:'kawara',sign:'forge'},
   {name:'Mampuku Temple',type:'chapel',u:21.6,v:2.7,a:PI,w:5,d:7.6,wall:'shikkui',roof:'kawara'},
   {name:'Apothecary',type:'shop',goods:'medicine',u:-20.4,v:9.6,a:-PI/2,w:5.6,d:4.8,wall:'shikkui',roof:'kaya',sign:'apothecary'},
   {name:'East Cottage',type:'house',u:20.6,v:12.2,a:PI/2,w:5.8,d:5,wall:'tsuchi',roof:'kawara',porch:1},
   {name:'Lane Cottage',type:'house',u:-4.4,v:25.2,a:PI+.04,w:6.2,d:4.8,wall:'tsuchi',roof:'kaya',chimney:1},
   {name:'South Cottage',type:'house',u:8.6,v:25.5,a:PI-.08,w:5.6,d:4.8,wall:'shikkui',roof:'kawara',porch:1},
   {name:'Corner Cottage',type:'house',u:-18.2,v:25.2,a:PI+.3,w:5.8,d:4.8,wall:'tsuchi',roof:'kaya',porch:1},
   {name:'Fire Watchtower',type:'tower',u:18.5,v:-25,a:.2,w:3.2,d:3.2},
   {name:'Kura Storehouse',type:'granary',u:-25,v:-21.6,a:.35,w:4.6,d:4.2,roof:'kaya'},
   {name:'Rice Paddy',type:'field',crop:'rice',u:-12.8,v:-23.8,a:.03,w:13,d:6.6},
   {name:'Daikon Field',type:'field',crop:'daikon',u:5.6,v:-23.9,a:-.04,w:12,d:6}],
  props:[['line',-13.6,7.2,0,5],['wood',-16.9,4.6,0],['cart',8.4,9,.5],['crates',-1.2,-8.2,.2],['crates',9.4,-10.4,-.2],['wood',-8.6,27,.1],['line',14.6,25.6,.5,4.4],
   ['tables',9.1,-8.9,0],['crates',-9.6,-1.2,.1],['pots',-18,5.5,0],['cart',-28.4,-7.6,1.2],['trough',28.6,-1.5,PI/2],
   ['koi',8.6,-19.6,0],['jizo',-29.4,2.2,PI/2,5],['banner',-3.1,-8.6,0,'festival'],['banner',11.6,-9.6,0,'festival'],['banner',-23.2,-9.4,0,'fruit'],['postbox',-9,-3,0],['bicycle',2.9,-9.4,.1],['notice',-3.4,9.2,.5],['sake',18.9,8.2,PI,3],
   ['parasol',7.7,7.3,-2.3],['hydrangea',25.4,7.3,.4],['hydrangea',-1.7,20.9,0],['toro',19.2,-2.6,0,1.25],['toro',24,-2.6,0,1.25],['fish',-22.6,17.2,.7],['screen',-29.6,-15.6,PI/2,5],['tensui',10.7,-2.2,PI],['rice',-22,-17.4,.35,5],['tanuki',-9.8,2.3,PI/2]],
  fences:[[[-8,22.6],[-8.6,28.3],[-.4,28.5],[-.6,22.7]],[[5,23],[4.6,28.6],[12.6,28.6],[12.2,23]],[[17.6,16],[17.4,8.8],[23.9,8.7]],[[-13.9,22.4],[-12.9,27.2],[-19,29],[-23,27.4]]],
  trees:[[-2.4,3.7,2.1],[-27.6,-12.5,1.7],[28.4,-19,1.6],[11.4,-21,1.3],[-15,15.8,1.2],[16.4,9,1.15],[-29,8,1.5],[29,18,1.6],[-28.5,20,1.4],[2.6,27.4,1.2],[15.8,27.8,1.3],[-27.8,-26.5,1.5],[25.5,-27.5,1.5]],
  stalls:[[-7.6,1.2,PI/2],[8.8,3.6,-PI/2],[12.7,-3,PI]],well:[3.7,2.8],
  lanterns:[[-16.9,-3.3,PI],[-9.4,-7.5,0],[-1.4,-7.6,0],[9.2,-3.6,PI],[19,-8.4,0],[-22.8,14.8,PI/2],[-2.2,18,0],[14.6,18,0],[-5.2,-2.6,PI],[24.3,9,PI/2]],
  strings:[[-5.2,-2.4,7,-3],[-5.2,-2.4,6.6,6.6]],
  benches:[[-.6,-3.1,PI],[6.4,-1.6,-PI/2],[-11,-7.9,0],[17.8,17,PI]],
  planters:[[-10.4,-3.2,0],[2.2,-9.2,0],[7.9,-10,0],[18.3,-1.9,0]],
  signs:[[-31,-5.2,-PI/2],[31,-4,PI/2]],
  yards:[[-1.7,-9.7],[18.8,-11.2]]},
 {// Randaira: a craft village strung along a winding lane, with a shrine,
  // a kiln and dye yards.
  plaza:[2.4,2,5.4],
  roads:[
   [1.3,[2,40],[1,28],[.5,20],[0,11],[2,2],[2,-9],[0,-19],[1,-28],[0,-40]],
   [.7,[-15,-9.4],[-8,-8],[1.8,-7.6]],[.9,[-22,4.2],[-12.8,4.9],[-6,4.6],[2,3]],[.7,[-16,16.6],[-7,18],[.5,18.5]],
   [.9,[12.5,-9],[7,-7.6],[2,-7]],[.7,[20.4,-19],[20,-8],[12.5,-7.9]],[.7,[17.5,5.8],[10,6.6],[3,4.2]],[.7,[17.5,19.4],[9,20.5],[.6,21]],
   [.5,[-12.4,22.6],[-10,18]],[.5,[12,23],[11,20.5]],[.5,[-22,-18],[-20,-9],[-15,-9]]],
  sites:[
   {name:'River Noodles',type:'shop',goods:'noodles',tall:1,low:'yakisugi',u:-5.2,v:-14.3,a:PI/2,w:5.9,d:4.5,wall:'shikkui',roof:'kawara',sign:'noodles',chimney:1},
   {name:'Herb House',type:'shop',goods:'medicine',u:7.6,v:-23,a:-PI/2,w:5.8,d:4.8,wall:'shikkui',roof:'kaya',sign:'herbs'},
   {name:'Carpenter',type:'shed',u:-8,v:-24.4,a:PI/2,w:7,d:5.4,wall:'tsuchi',roof:'kawara',sign:'carpenter'},
   {name:'Forge',type:'forge',u:9,v:13.6,a:-PI/2,w:6,d:4.8,roof:'kawara',sign:'forge'},
   {name:'Ranchaya Tea House',type:'inn',goods:'tea',u:-7,v:11.6,a:PI/2,w:7.2,d:5.8,wall:'shikkui',roof:'kaya',sign:'tea'},
   {name:'Shrine',type:'shrine',u:20.5,v:-23,a:0,w:5.2,d:5},
   {name:'Kiln Yard',type:'kiln',u:-21.6,v:-.6,a:0,w:4.2,d:4.2},
   {name:'Weaver\u2019s Cottage',type:'house',u:-12.4,v:25.8,a:PI,w:6,d:4.8,wall:'tsuchi',roof:'kaya',porch:1},
   {name:'Dyer\u2019s Cottage',type:'house',u:12,v:26.2,a:PI-.1,w:6,d:4.8,wall:'shikkui',roof:'kawara',porch:1},
   {name:'Hill Cottage',type:'house',u:-22.6,v:-22.4,a:.2,w:6,d:5,wall:'shikkui',roof:'kaya',chimney:1},
   {name:'Orchid Beds',type:'field',crop:'orchid',u:-25,v:11.4,a:0,w:6.4,d:13}],
  props:[['dye',24.6,-11.6,.15,0],['dye',24.9,-8.6,.15,1],['dye',24.7,-5.6,.1,2],['pots',-17.6,-6.6,0],['pots',-18.1,6.4,0],['wood',-24.9,-4,PI/2],['cart',-12.4,-27,.4],['line',-5.6,25.6,.3,4.4],
   ['crates',8.2,-18.3,.1],['tables',-2.6,15.9,PI/2],['wood',5.6,24.4,0],['crates',-7.6,1.7,.2],['trough',5.2,-14,PI/2],
   ['koi',-10.6,-11.2,0],['jizo',4.6,24.2,-PI/2,4],['banner',17.2,-17.4,0,'shrine'],['banner',23.8,-17.4,0,'shrine'],['banner',-3,8.2,PI/2,'festival'],['postbox',-3.4,1.4,PI/2],['bicycle',4.9,16.2,PI/2],['notice',9.4,3.7,-.8],
   ['parasol',-2.7,-.8,PI/2],['hydrangea',12.7,4.9,0],['hydrangea',-13.2,8.6,.3],['fish',-19.4,8.6,.3],['screen',-27.6,-16.2,PI/2,4],['tensui',-4.6,-10.4,PI/2],['rice',-12.4,-20.6,.5,4],['tanuki',-2.8,7.6,PI/2]],
  fences:[[[-9,22.8],[-8.4,28.4],[-17,28.6],[-16.2,23]],[[8.4,23.6],[8.2,28.8],[16.4,28.8],[15.9,23.6]],[[-18.6,-19],[-18.2,-25.6],[-26.6,-26.6],[-26.6,-18.8]]],
  trees:[[6.8,-2.6,2],[26.5,-17,1.5],[15.6,-27,1.4],[-28.2,-13,1.6],[27.8,4,1.6],[-28.5,21.5,1.5],[25.6,23,1.5],[4.4,-28.2,1.2],[5.6,9.3,1.15],[-20,19.8,1.2],[27.5,-27,1.5],[-9.6,-18.6,1.1],[24.6,15,1.2]],
  stalls:[[-4.6,-1.4,PI/2],[10.2,2.6,-PI/2],[5,12.6,-PI/2]],well:[5.2,1.8],
  lanterns:[[4.2,-8.9,0],[-3.2,-5.8,PI],[-1.9,5.6,PI],[3,16.8,0],[17.7,-7,0],[18.3,-18.2,0],[22.7,-18.2,0],[-9.6,6.7,PI],[2.7,-19.4,0],[13.4,8,PI]],
  strings:[[-2.2,-4.6,8,-3.8],[-2,6.4,7.9,3.9]],
  benches:[[7.7,.2,-PI/2],[-1.4,-2.8,PI/2],[23.4,-19.5,0],[-5.4,19.4,PI]],
  planters:[[-2.4,9.2,PI/2],[-2.2,-11.1,PI/2],[4.5,-20.9,PI/2],[9.5,-8.4,0]],
  signs:[[3.6,31,0],[3,-31,PI]],
  yards:[[7.8,-9.8],[-17.6,2.8]]}
]
for(const [i,t] of villages.entries()){
 const p=t.plan=townPlans[i]
 p.grow=[]
 for(const s of p.sites){s.x=t.x+s.u;s.z=t.z+s.v;s.c=cos(s.a);s.s=sin(s.a);s.town=t}
}
// Position inside a turned building: x runs along the front, z towards it.
function siteLocal(s,x,z){const dx=x-s.x,dz=z-s.z;return [dx*s.c-dz*s.s,dx*s.s+dz*s.c]}
function townSite(x,z,pad=0,walls=false){
 for(const t of villages){
  if(abs(x-t.x)>townSize+6||abs(z-t.z)>townSize+6)continue
  for(const s of t.plan.sites){
   if(walls&&s.type==='field')continue
   const [u,v]=siteLocal(s,x,z)
   if(abs(u)<s.w/2+pad&&abs(v)<s.d/2+pad)return s
  }
 }
}
// Ground that grass and shrubs stay off: buildings, stalls and the well.
function townBusy(t,x,z,pad=0){
 if(townSite(x,z,pad))return true
 // The swept ground in front of a shop.
 for(const s of t.plan.sites)if(s.sign){const [a,b]=siteLocal(s,x,z);if(abs(a)<s.w/2+.3&&b>0&&b<s.d/2+2.6)return true}
 const u=x-t.x,v=z-t.z,p=t.plan
 if(hypot(u-p.well[0],v-p.well[1])<2.5+pad)return true
 for(const [a,b] of p.stalls)if(hypot(u-a,v-b)<1.9+pad)return true
 for(const b of t.buildings)if(abs(x-b.x)<3.95+pad&&z-b.z> -3.2-pad&&z-b.z<4.3+pad)return true
 return false
}
// Distance to the nearest trodden earth. The widths vary so edges look worn.
function townRoad(t,x,z){
 const u=x-t.x,v=z-t.z,p=t.plan
 if(abs(u)>44||abs(v)>44)return 99
 let d=max(0,hypot(u-p.plaza[0],v-p.plaza[1])-p.plaza[2])
 for(const [w,...pts] of p.roads)for(let i=1;i<pts.length;i++){
  const [a,b]=pts[i-1],[c,e]=pts[i],dx=c-a,dz=e-b
  const k=clamp(((u-a)*dx+(v-b)*dz)/(dx*dx+dz*dz))
  d=min(d,max(0,hypot(u-a-k*dx,v-b-k*dz)-w))
 }
 const s=townSite(x,z,.5,true)
 if(s)d=min(d,.1)
 const edge=max(abs(u),abs(v))
 return d+max(0,d>0?.16*sin(u*1.9+v*.7)+.13*sin(v*2.3-u):0)+.35*max(0,edge-33)
}
