const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 const p=await browser.newPage({offline:true,viewport:{width:800,height:450}})
 const errors=[]
 p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,500))})
 try{
  await p.goto(pathToFileURL(path.resolve('Checks/Wardrobe05.html')).href,{waitUntil:'domcontentloaded',timeout:120000})
  await p.waitForFunction(()=>document.getElementById('load').hidden,null,{timeout:90000})
  const report=await p.evaluate(()=>window.inspectWorld(`(()=>{
    const stats=[]
    for(const [role,list] of Object.entries(DATA.story.roles))for(const [i,p] of list.entries()){
     const a=StoryCast.actor(role,i)
     StoryCast.deploy(a,{x:-70,z:51})
     for(let j=0;j<3;j++){animateActor(a,.016,0);StoryCast.face(a,.016)}
     a.root.updateMatrixWorld(true)
     const pack=a.root.getObjectByName('Belt'),flap=a.root.getObjectByName('Flap')
     const armed=a.webbing.userData.slots.indexOf('PatrolWebbing')
     const untouched=actors.find(o=>o.webbing&&!o.pacific)
     if(untouched&&!untouched.webbing.material[armed].visible)throw Error('shared gear changed')
     if(!a.root.getObjectByName('Blouse'))throw Error('Blouse '+role+i)
     if(['guard','player','jackson'].includes(role)&&!pack)throw Error('Belt '+role+i)
     if(flap&&!Number.isFinite(flap.quaternion.w))throw Error('cloth track')
     const body=a.root.getObjectByName('Blouse'),box=new T.Box3().setFromObject(body).getCenter(new V()).sub(a.root.position)
     if(box.y<.55||box.y>1.8||Math.abs(box.x)>.5||Math.abs(box.z)>.5)throw Error('bind position '+box.toArray())
     const slot=a.webbing.userData.slots.indexOf('Object_105')
     if(a.webbing.material[slot].visible)throw Error('plate visible')
     stats.push({role,i,head:p.gear.helmet,bodyCenter:box.toArray(),flap:!!flap})
     a.root.visible=false
     StoryCast.release(a)
     if(!a.webbing.material[slot].visible||a.root.getObjectByName('Blouse'))throw Error('release')
    }
    return stats
  })()`))
  if(errors.length)throw Error(errors.join('\n'))
  const folder=path.resolve('../../evidence/5/wardrobe')
  fs.mkdirSync(folder,{recursive:true});fs.writeFileSync(path.join(folder,'bind.json'),JSON.stringify(report,null,2))
  console.log(report.length,'costume profiles passed',report[0])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
