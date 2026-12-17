// Extend the ground below the aircraft past the edge of the walkable map.
// Low-frequency ridge relief and high-frequency tree crowns use the same fixed seed.
const Horizon=(()=>{
 let band,bank
 function build(){
  band=new T.Group();band.name='Pacific foothills';scene.add(band)
  const hash=(x,z)=>{const f=Math.sin(12.784*x+47.291*z)*48193.14159;return f-Math.floor(f)}
  function hill(x,z){
   const edge=smooth((Math.max(Math.abs(x),Math.abs(z))-78)/35)
   const height=11+6*sin(x*.042+z*.017)+8*cos(z*.067+x*.011)+4*sin(x*.113+z*.142)
   const strip=smooth((abs(x+66)-23)/36)
   const water=1-smooth((abs(x+6+22*sin(z*.027))-4)/16)
   return -5+edge*(height*(.42+.58*strip)-19*water)
  }
  const size=550,bed=new T.PlaneGeometry(size,size,152,152)
  bed.rotateX(-PI/2)
  const p=bed.attributes.position,u=bed.attributes.uv
  for(let i=0;i<p.count;i++){
   const x=p.getX(i)-60,z=p.getZ(i)+74
   p.setXYZ(i,x,hill(x,z),z);u.setXY(i,x*.076,z*.076)
  }
  bed.computeVertexNormals()
  band.add(new T.Mesh(bed,new T.MeshLambertMaterial({map:maps.forest_ground_06_Diffuse,color:0x677044})))
  const channel=new T.PlaneGeometry(size,size)
  channel.rotateX(-PI/2)
  const lake=new T.Mesh(channel,new T.MeshStandardMaterial({color:0x4d6862,roughness:.25}))
  lake.position.set(-60,-4.8,74);band.add(lake)
  const leaves=new T.IcosahedronGeometry(1,1)
  const points=leaves.attributes.position
  for(let i=0;i<points.count;i++){
   const x=points.getX(i),z=points.getZ(i),y=points.getY(i)
   points.setXYZ(i,x,y*(.8+.36*hash(x,z)),z)
  }
  leaves.computeVertexNormals()
  for(let i=0;i<points.count;i++){const n=new V().fromBufferAttribute(points,i).normalize();leaves.attributes.normal.setXYZ(i,n.x,n.y,n.z)}
  const temp=new T.Object3D(),colors=[0x455331,0x344a2e,0x3b5236,0x556545,0x667143].map(c=>new T.Color(c))
  bank=new T.InstancedMesh(leaves,new T.MeshLambertMaterial(),6100)
  let n=0
  for(let i=0;i<9350&&n<6100;i++){
   const x=-226+hash(i,17)*315,z=-182+hash(i,18)*520,y=hill(x,z)
   if(Math.max(abs(x),abs(z))<84||y< -4.98||abs(x+66)<21&&z<120&&z> -70)continue
   const width=2.1+hash(i,22)*4.2
   temp.position.set(x,y+.57*width,z)
   temp.scale.set(width,width*(.7+.51*hash(i,16)),width*.9)
   temp.rotation.set(0,i,0);temp.updateMatrix()
   bank.setMatrixAt(n,temp.matrix);bank.setColorAt(n,colors[i%colors.length]);n++
  }
  bank.count=n;band.add(bank)
 }
 function frame(on){
  if(on&&!band)build()
  if(band)band.visible=on
 }
 return {frame}
})()
