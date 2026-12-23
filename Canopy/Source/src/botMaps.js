// 2.26.1: what the bots know about the big PvP maps, the way a person who has
// played them does: the places worth holding, the ways between, which place is
// for which gun. pvpBots.js turns it into play: openings, angles, rotations.
//  u across, h height, w along, metres from the middle of the map. Both ends are
//  the same, so each place is written once for the +w end and laid at both.
// areas: [name, u0,u1, w0,w1, h0,h1], the first that fits is where somebody is.
// posts: [name, area, u,h,w, for, open]. `for` is the guns it suits (long, mid,
//  close); `open` how often it is somebody's first place of a life.
// gates: doors, stairs and gaps people come through. A post watches those it sees.
const BotMaps={
 meridian:{
  areas:[['pool',10,16,-8,8,-2,-.1],['upstairs',-18.5,-7.45,-20,20,2.2,5],['balcony',-7.45,7.45,-20,20,2.2,5],['slab',-17,-12,-2,2,.3,2.2],['stairs',-2.1,2.1,-12,12,.3,2.2],['terrace',7.2,18.5,-20,20,-.1,1],['corridor',-10.8,-7.2,-20,20,-1,1],['rooms',-18.5,-10.8,-20,20,-1,1],['lobby',-7.2,7.2,-20,20,-1,2],['hall',-18.5,18.5,-27,27,-1,1]],
  posts:[
   ['stair head','balcony',-1.2,3.2,12.8,'long',1],['stair head east','balcony',1.8,3.2,12.8,'long',.8],
   ['east balcony','balcony',6.8,3.2,7.8,'long',1],['east balcony back','balcony',6.8,3.2,16.8,'mid',.4],
   ['west balcony','balcony',-5.2,3.2,7.8,'long',1],['west balcony middle','balcony',-5.2,3.2,1.5,'mid',.1],['east balcony middle','balcony',5.5,3.2,1.5,'mid',.1],
   ['open rooms','upstairs',-9.2,3.2,12.8,'mid',.8],['open rooms back','upstairs',-13.2,3.2,9.8,'mid',.5],['top of the slab','upstairs',-17.2,3.2,5.8,'close',.3],
   ['lobby west','lobby',-5.2,0,7.8,'mid',.8],['lobby east','lobby',6.8,0,8.8,'mid',.8],['under the stairs','lobby',-3.2,0,5.8,'mid',.5],['foot of the stairs','lobby',2.8,0,7.8,'close',.5],['lobby back','lobby',-6.2,0,15.8,'mid',.2],
   ['corridor end','corridor',-9.2,0,17,'long',1],['corridor middle','corridor',-9.2,0,4,'close',.2],
   ['guest room','rooms',-14.2,0,12,'close',.4],['slab room','rooms',-15.2,0,2.8,'close',.4],
   ['garden doors','terrace',7.8,0,18.8,'long',.6],['terrace','terrace',15.8,0,14.8,'long',1],['pool end','terrace',9.8,0,14.8,'long',.8],['pool side','terrace',16.8,0,10.8,'mid',.5],['the bar','terrace',9.2,0,5.8,'mid',.4],
   ['in the pool','pool',13,-1.4,3.5,'close',.3]],
  gates:[[0,.3,6],[0,3.2,12.2],[-7.2,0,8],[-7.2,0,17],[7.2,0,11],[7.2,0,4],[-7.4,3.2,5.2],[0,0,20],[13,0,20],[-14,0,20],[13,-.4,7],[-16.6,.6,1],[-12.8,2.8,1],[-9.2,0,0],[0,0,1]]},
 drydock:{
  areas:[['deck',-5.2,5.2,-20,20,2.6,5],['gangway',-12.6,-4.9,-1.2,1.2,.25,3],['gangway',4.9,12.6,-1.2,1.2,.25,3],['hold steps',-2.5,-.9,-11.4,11.4,.3,2.6],['dock floor',-9,9,-20.5,20.5,-3,-1.8],['ramps',-9.2,9.2,-20.6,20.6,-1.8,-.2],['hold',-7,7,-13.2,13.2,-.2,1.5],['west quay',-18.5,-7,-20.5,20.5,-.2,1],['east quay',7,18.5,-20.5,20.5,-.2,1],['apron',-18.5,18.5,-29,29,-.2,1]],
  posts:[
   ['dock head','dock floor',4.8,-2.6,19.8,'long',.5],['dock head west','dock floor',-5.2,-2.6,16.8,'long',.8],['beside the keel','dock floor',7.8,-2.6,9.8,'mid',.6],['keel blocks','dock floor',-8.2,-2.6,12.8,'mid',.5],['under the keel','dock floor',2,-2.6,5,'close',.3],
   ['hold hole','hold',-4.2,0,10.8,'mid',.8],['hold back','hold',.8,0,12.8,'mid',.7],['foot of the steps','hold',-.2,0,9.8,'mid',.5],['east hole','hold',3.6,0,6.8,'close',.6],['middle of the hold','hold',-3,0,2.5,'close',.2],
   ['west apron','apron',-9.2,0,21.8,'long',.7],['east apron','apron',9.8,0,21.8,'long',.7],['dock edge','apron',3.8,0,21.8,'long',.2],
   ['west quay','west quay',-9.4,0,12.8,'long',1],['crane rail','west quay',-10.2,0,15.8,'long',.6],['west containers','west quay',-16.2,0,4.8,'close',.4],['west gangway','west quay',-13.4,0,2.2,'mid',.3],
   ['east quay','east quay',9.8,0,15.8,'long',1],['east containers','east quay',16,0,8,'mid',.4],['east gangway','east quay',13.4,0,2,'mid',.3],
   ['bow','deck',-4.2,3.2,14.8,'long',.5],['over the steps','deck',-1.2,3.2,11.8,'mid',.8],['deck west','deck',-4,3.2,3.6,'mid',.5],['deck east','deck',4.4,3.2,3.6,'mid',.5],['hatch edge','deck',3.6,3.2,11.6,'mid',.5]],
  gates:[[-7,0,9],[7,0,6],[-7.3,0,21],[7.3,0,21],[-7.3,-2.6,14],[7.3,-2.6,14],[-12.8,0,0],[12.8,0,0],[-5,3.2,0],[5,3.2,0],[-1.7,0,5.2],[-1.7,3.2,11.8],[-13,0,20],[13,0,20],[0,-2.6,0],[0,0,1]]},
 // 2.32. The track itself has no post: it is a place to cross, not to stand.
 laststop:{
  areas:[['shops',6.1,17.5,-13.5,13.5,2.6,6],['hall',-13.5,6.1,-12.1,12.1,2.6,6],['stairs',-9.7,-6.3,-19,19,.3,3.6],['escalator',4.2,6,-19,19,.3,3.6],['back stair',9.1,11,-8.6,8.6,.3,3.6],['track',-4.4,3.2,-28,28,-2,-.2],['train',-17,-13.5,-20,20,-1,2],['start',-13.5,-2.6,-27.5,-20.5,-1,2],['start',-13.5,-2.6,20.5,27.5,-1,2],['platform',-13.5,-2.6,-20.5,20.5,-1,2],['far platform',1.4,6.1,-20.5,20.5,-1,2],['tunnel',6.1,11.3,-20.5,20.5,-1,2],['plant rooms',11.3,17.5,-20.5,20.5,-1,2]],
  posts:[
   ['platform end','platform',-10.4,0,19.2,'long',1],['edge of the platform','platform',-3.8,0,17,'long',.7],['by the machines','platform',-10.2,0,7.6,'mid',.7],['behind the pillar','platform',-4,0,9.8,'mid',.6],['foot of the stairs','platform',-5.6,0,12.4,'mid',.4],
   ['front car','train',-15.1,0,14.4,'close',.8],['middle car','train',-15.1,0,4.6,'close',.5],['car door','train',-14.6,0,10.4,'close',.5],
   ['top of the stairs','hall',-10.4,3.8,11.2,'long',1],['ticket gates','hall',-5.6,3.8,8.4,'mid',.9],['over the track','hall',-3.4,3.8,7.6,'long',.6],['escalator top','hall',3.4,3.8,10.2,'mid',.6],['the bridge','hall',-1,3.8,3.4,'mid',.2],['by the booth','hall',-11.6,3.8,2.4,'close',.2],
   ['newsstand','shops',7,3.8,7.8,'close',.6],['coffee bar','shops',6.9,3.8,3.8,'mid',.4],['store room','shops',8.4,3.8,11.2,'close',.3],['back room','shops',13.4,3.8,6.4,'close',.4],
   ['far platform','far platform',2.6,0,19.2,'long',.7],['far arch','far platform',4.8,0,9,'mid',.4],
   ['tunnel end','tunnel',7.8,0,19,'long',.7],['tunnel crates','tunnel',8.6,0,14.8,'close',.4],['pump room','plant rooms',12.6,0,3,'close',.2],['switch room','plant rooms',12.4,0,11.4,'close',.3]],
  gates:[[-11.5,0,20.5],[-5,0,20.5],[-8,0,18.8],[-8,3.8,11.8],[5.1,0,18.8],[5.1,3.8,11.8],[10,0,1.8],[10,3.8,8.6],[-3.5,-.5,14.9],[2.3,-.5,14.9],[6.1,0,17.4],[6.1,0,5.6],[6.1,0,12.2],[11.3,0,1],[11.3,0,12.2],[-13.5,0,10.4],[-13.5,0,3],[6.1,3.8,.8],[6.1,3.8,6.6],[9,3.8,.7],[9,3.8,11.4],[0,3.8,0],[-8,0,1]]}}
