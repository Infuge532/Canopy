// Checks that the production build holds every part of this release,
// without a browser. Run after node build.cjs:  node release-218-check.cjs
const fs=require('fs'),assert=require('node:assert/strict')
process.chdir(__dirname)
const html=fs.readFileSync(process.argv[2]||'../Canopy.html','utf8')
const version=require('./package.json').version
const failed=[],check=(name,fn)=>{try{fn();console.log('ok   '+name)}catch(e){failed.push(name);console.log('FAIL '+name+'  '+e.message.slice(0,300))}}
const has=(...l)=>{for(const s of l)assert.ok(html.includes(s),'missing '+s)}
check('version '+version+' in the title, game and desktop app',()=>{assert.equal(version,'2.24.11');assert.equal(require('./desktop/package.json').version,version);has('<title>Canopy '+version)})
check('production build has no test hooks',()=>assert.ok(!html.includes('window.inspectWorld=')))
// From 2.17.0
check('2.17.0: close-up detail for the story cast',()=>has('const SoldierFinish='))
check('2.18: round PvP arena for 1v1 and 2v2',()=>has('const Arena=(()=>{','id="pvpOne"','id="pvpTwo"','const R2=room=>room.size*2'))
check('2.18: three-gun loadout screen',()=>has('id="pvpGuns"','picks??=loadPicks()','Arsenal.arm(kit);propReset()'))
check('PvP allows legendary and mythic guns, Midas is only found',()=>has('barred=i=>i===GOLD,','95,50,13,150,40,50,'))
check('2.18: duels use stock guns',()=>has("if(typeof Gunsmith!=='undefined')Gunsmith.reset()\n  Arsenal.arm(kit)"))
check('2.18.1: co-op guest accepts camp leaders over 100 health',()=>has('function validRow(row,most=100)','!m.npc.every(r=>validRow(r,400))'))
check('2.17.0: downed save opens the recovery screen',()=>has("'Checkpoint recovery'",'sanitize();clearStride();resetRoll();cancelExchange();clearPlacement()'))
check('2.17.0: starting survival resets the last game',()=>has("leaveBasin();state='menu'"))
// Gun upgrades last one game
check('upgrades travel inside the saved game',()=>has('gunParts:Gunsmith.save()','Gunsmith.load(d.gunParts)'))
check('a new game starts with plain guns',()=>has('Arsenal.reset();Gunsmith.reset()'))
check('upgrades are not kept on the device',()=>{has("localStorage.removeItem('canopy.gunsmith.v1')");assert.ok(!/localStorage\.setItem\([^)]*gunsmith/i.test(html)&&!html.includes("setItem(KEY,JSON.stringify(profile))"),'gunsmith still writes to the device')})
// Parts and tune-ups for every gun
check('Tune-ups tab with five stats, three levels',()=>has("damage:{name:'Damage'","rate:{name:'Fire rate'","reload:{name:'Reload'","control:{name:'Recoil'","range:{name:'Range'",'const MAX=3'))
check('parts for found guns',()=>has("const GUNS=['Rifle','Pistol','SMG','Sniper',...gunCards.slice(4).map(c=>c.name)]","silencer:{name:'Silencer',price:150,guns:without(6)"))
check('co-op shots carry the upgrade code',()=>has('function gunBoostOf(u)','{...fabric,gun,u}'))
// Legendary and mythic guns
check('five new guns',()=>has("{name:'Tempest'","{name:'Dragonbreath'","{name:'Eclipse'","{name:'Wraith'","{name:'Leviathan'"))
check('exact stats panel',()=>has('function stats(i)','function details(i)'))
check('random loot by rarity',()=>has('function rollGun(where=','GUN_CHANCE.box'))
check('camp guns on the wall',()=>has('mount,mounts,rollGun'))
check('older saves with 4, 11, 16 or 36 guns load',()=>has('[4,11,16,36,propCapacity.length].includes(d.propStock.length)'))
// Powers of the legendary and mythic guns
check('2.20: Eclipse and Tempest bodies',()=>has('const LegendKills=(()=>{','LegendKills.mark(a,surface?.gun,source)','LegendKills.mark(r,surface?.gun,a)'))
check('2.20: Eclipse loot can be found and sold',()=>has("const ECLIPSE=[['shard',1,1]",'umbra:420,crown:1000'))
check('2.20: Fire Breath, Ghost Walk and Depth Charge',()=>has('const LegendPowers=(()=>{','LegendPowers.breath(o.clone(),d.clone())','LegendPowers.veilOf(b)','LegendPowers.stick(point'))
check('2.21: 20 more guns',()=>has("{name:'Kestrel'","{name:'Mule'","{name:'Singularity'",'const longSpecs={'))
check('2.21: powers work in PvP',()=>has('LegendPowers.arena(p,m)','LegendKills.duel(p.avatar,m.w)','LegendPowers.duelHit(a,gun)','const DUEL={'))
// PvP overhaul and the weapon bar
check('2.22: takedowns, gun feel, mantling and first-person death',()=>has('const DuelKills=','const GunFeel=','const Mantle=','const DeathView='))
check('2.22: gun and building finish',()=>has('const GunFinish=','const BuildFinish='))
check('2.22: Sluice map, Duel mode and win sequence',()=>has('const Sluice=','const Match=','Match.duel()'))
check('2.22: co-op turns other versions away',()=>has('m.protocol!==22','protocol:22,',"label='canopy-pacific-v11'"))
check('2.22: white weapon bar',()=>has('const GunBar=','id="gunBar"','GunBar.paint()','id="throws"'))
check('2.22: 14 more guns with powers',()=>has("{name:'Rivet Gun'","{name:'Yellowjacket'","{name:'Storm Crown'","{name:'Starfall'",'const PIN=36,FLARE=37'))
check('2.22: powers wired into shots, reloads and enemy aim',()=>has('LegendPowers.pierce(from,dir,limit,gun)','LegendPowers.after(from,dir,point','LegendPowers.aim(propIndex','LegendPowers.reloaded()','LegendPowers.lure(a,enemy)','LegendPowers.charging(propIndex)'))
check('2.22: duel hits pin and pull, co-op protocol 22, arena 26',()=>has('LegendPowers.wounded(m?.w,source)',"protocol:22",'VERSION=27','[4,11,16,36,propCapacity.length].includes(d.propStock.length)'))
// 2.24: modern guns, the conversation scene, the loadout screen, crates and PvP maps
check('2.24.4: 1v1 final kill plays as it happened, then a side view of the slow round hitting',()=>has('room().size===1&&!s.calm?s.events.filter(e=>e.kind===\'shot\'','function bulletCam(dt)','function rewind(at)','B.phase===\'first\'&&s.clock>s.kill+1000','poseFall(a,dt*slow)','s.cut={...CUT,black:s.t+3.3','bloodHit(vic,60,eye'))
check('2.24.12: final kill replay uses the real shot start and hit spot, holes on rivals',()=>has('decodeAnchor(vic,B.hit.a)','vec(B.shot?.o)','rewind(B.at)','if(!s.o&&from?.isVector3)s.o=','if(!melee&&surface?.anchor)addClothMark(a,surface.anchor)','addClothMark(a,m.a)','followCloth(a)'))
check('2.24.4: PvP maps rebuilt with real textures, decor and a mood each, and skilled AI bots for 1v1 and 2v2',()=>has('function kit({X,Y,Z,block,floorY,M}){','function dressRuins(){','function dressYard(){','function dressOutpost(){','const M=DuelMaps.materials(),K=DuelMaps.kit({X,Y,Z,block,floorY:sluiceFloor,M})','(DuelMaps.has(b?.map)?DuelMaps.INFO[b.map].light','const Bots=(()=>{','id="pvpLv3"','if(m.t===\'hit\'&&b.isHost&&Bots.has(m.to))Bots.wound(m.to,+m.n,p,m)','{name:\'Elite\',react:[.19,.27]'))
check('2.24.5: dark tactical menu music in place of the jungle on the start menus',()=>{has('const MENU_LOOP=45.714285714','function menuScene(){','song.loopEnd=Math.min(MENU_LOOP,buffer.duration)','connect(ambBus||master)');has('"menu":"T2dnUw')})
check('2.24.6: bots shoot the host too (player id 0 was taken for no target)',()=>{has('const t=bot.target!=null&&agentOf(ctx,bot.target)','for(let k=Math.ceil(dt/.008),i=0;i<k;i++)hand(bot,ctx,dt/k)');assert(!html.includes('bot.target&&agentOf('))})
check('2.24.7: time of day for PvP maps and a sound bed for each map',()=>has('const TIMES=[null,.03,.22,.46,.53,.75]','id="pvpTime5"','pvpPhase=TIMES[b?.time]??','function mapAmbience(){','"amb_outpost":"T2dnUw','"amb_yard":"T2dnUw','"amb_ruins":"T2dnUw','"amb_sluice":"T2dnUw','"amb_night":"T2dnUw'))
check('2.24.8: mode select as three opening panels with an Arena entry, and a full PvP loadout screen',()=>has('id="chooseArena"','--art-arena:url(data:image/jpeg;base64,/9j/','#theatreChoices .th-card:is(:hover,:focus-visible,[data-pad-focus]){flex-grow:1.85','$(\'chooseArena\').onclick=','id="pvpEquip"','class="pvpRack"','function padRoom(t){','@keyframes pvpDrift'))
check('2.24.9: the loadout shows the real gun model turning live in the bay, under its name',()=>has('function bayFrame(t){','renderer.readRenderTargetPixels(bay.target','if(!bayShow(i)&&','#pvpRoom #pvpBigPic.live{inset:calc(clamp(52px,7.4vw,124px)*.9 + 18px)','.pvpBay{display:block'))
check('2.24.10: bots take different lanes between lives and remember the match',()=>has('function findLanes(a,b){','function choosePlan(bot,ctx){','const MEMORY=[.3,.55,.78,.9],SLIP=[.3,.2,.13,.08]','function follow(bot,ctx){','intel:newIntel(),plan:null','2.24.10: somewhere on one of the lanes'))
check('2.24.11: moving in the duel countdown, solid roofs, higher pull-ups in PvP, more props',()=>has('const k=s=>+keys.has(s),','rooted:duel&&rd?.phase===\'done\'','const most=()=>basin?.pvp?2.75:MOST','const grab=()=>basin?.pvp?2.15:1.45','function propsYard(){','P(slab,u,3.5,s*17.5,9.4,.24,5.3,true)','PB(M.concrete,0,2.85,0,7,.5,7,true,0,0,.07)','a survey team\'s kit'))
check('2.24.2: new loading screen, main menu and mode select look',()=>has('class="ld-steps"','class="ld-tip"','2.24.2 front end: an original Canopy look','#menu .deploy{background:linear-gradient(90deg,#f6be62','2.24.2: mode select and campaign screens'))
check('2.24.3: key art menu, cinematic loading screen, modern issued pistol and the Dev Test Gun',()=>{has('2.24.3 front end: full-bleed key art','--art-menu:url(data:image/jpeg;base64,/9j/','--art-load:url(data:image/jpeg;base64,/9j/','--art-modes:url(data:image/jpeg;base64,/9j/','var(--art-modes) 50% 50%/cover','class="ld-intel"','class="ld-kicker"','GunWorks.sidearm(bench(),issuedSide)','DEV_GUN=true,DEV=-3,DEV_NAME=\'Dev Test Gun\'','Arena.dev?.(gun)');assert(!html.includes('__MENUART__')&&!html.includes('__LOADART__')&&!html.includes('__MODEART__'))})
check('2.24.1: PvP maps dressed: earth bastions, blast walls, light towers, props, fluted columns',()=>has('const hesco=(u,w,len,a=0,h=1.4,isSolid=true,lift=0)=>','const tWalls=(u,w,len,a=0,h=3.6)=>','const lightTower=(u,w,a=0)=>','fluted shaft','M.rock=surface(\'rock_face_01\''))
check('2.24.1: lower holo on the AR-07 and aiming that follows it',()=>has('const SIGHT_Y=.094','g.userData.sightY=GunWorks.SIGHT_Y','mix(-.227,-(rig.userData.sightY??.124),zoom)','function holoSight(','function prongHider(','function can(','function squircle('))
check('2.24.1: crates have board grain and chipped paint',()=>has('function boards(base,dark,seed','function painted(paintC,under,seed)','board0:boardMat(','dropPanel:std('))
check('2.24: GunWorks builds the found guns, the AR-07 and the sniper',()=>has('const GunWorks=(()=>{','GunWorks.build(bench(),','GunWorks.ar07(g)','GunWorks.holoRig(optic)','GunWorks.sidearm(bench(),modernSide[i])','GunWorks.longMag()'))
check('2.24: talking to a villager is a scene and the world keeps moving',()=>has('TownLife.talkFrame(dt)','TownLife.talkPose(r,dt)','TownLife.talkClean(r)','#talk:not(.bench):before','resting=[\'lost\',\'paused\',\'pack\'].includes(state)&&!talk'))
check('2.24: the backpack screen is a loadout screen',()=>has('#packTitle:before{content:"Field pack"','.cell.picked:after'))
check('2.24: rebuilt arms, bandit and supply-drop crates',()=>has('function armsCase(','function plankCrate(','function dropCrate('))
check('2.24: three PvP-only maps, built only when a match is played on one',()=>{has('const DuelMaps=(()=>{','const DUEL_LOTS=','if(DuelMaps.has(b.map))DuelMaps.build(b.map)','id="pvpOutpost"','id="pvpYard"','id="pvpRuins"');assert.ok(!/construct\(\)\{[^]*?DuelMaps\.build/.test(html.slice(html.indexOf('async function construct'),html.indexOf('async function construct')+3000)),'built in the solo world')})
// Drop-in characters
check('MetaHuman and .glb character loader',()=>has('const CustomCast=',"if(typeof CustomCast!=='undefined')CustomCast.step(dt);","if(typeof CustomCast!=='undefined')await CustomCast.prepare()"))
check('character data is in the build',()=>{const m=html.match(/"customCast":(\[.*?\]|\{)/);assert.ok(m,'no customCast data')})
if(failed.length){console.log(failed.length+' failed');process.exit(1)}
console.log('Canopy '+version+': every release check passed')
