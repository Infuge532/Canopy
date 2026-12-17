for(let n of ['gallery','wild-test','roam-test','terrain-test','encounter-test']){
let suite=require('fs').readFileSync(n+'.cjs','utf8').replace(/await p.locator\('#mode'\).click\(\);await p.locator\('#start'\).click\(\)/,n==='gallery'?'$&':'await inspect(\'hideHUD=false;state="play";patrols=false;resetRound()\')')
console.log(n)
await eval('(async()=>{'+suite+'})()')
if(n==='gallery')await snap('pair')
}
await p.evaluate(()=>window.inspectWorld('hideHUD=false;state="play";patrols=true;resetRound()'))
await p.waitForTimeout(1200)
console.log('Ultra fps',await p.evaluate(async()=>{let t=performance.now();for(let i=0;i<60;i++)await new Promise(requestAnimationFrame);return 60000/(performance.now()-t)}))
