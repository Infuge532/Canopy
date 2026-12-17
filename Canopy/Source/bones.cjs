const inspect=fn=>p.evaluate(s=>window.inspectWorld(s),fn)
console.log(await inspect(`let a=actors[1];place(a,0,0);a.root.updateMatrixWorld(true);let q={};a.skin.traverse(b=>{if(b.isBone&&/Arm|Hand$|Spine|Head$|Neck|Foot$|Leg$/.test(b.name))q[b.name]=a.root.worldToLocal(b.getWorldPosition(new V())).toArray().map(v=>v.toFixed(3))});q`))
console.log(await inspect(`solids.filter(o=>Math.abs(o.x+8)<3+o.r&&o.z>-4&&o.z<17).map(o=>[o.x,o.z,o.r].map(n=>n.toFixed(2)))`))
