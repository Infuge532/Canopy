# How Call of Duty works, and what Canopy should take from it

Researched 19 December 2026 by five research agents, one each on the series history, gunplay, movement and animation, maps and UI, and technology.

## The short version

1. **Call of Duty feels good because nothing makes you wait.** It targets 60 frames a second, your gun answers at once, fights last about a quarter to a third of a second, and you are back in the next fight quickly. The setting matters less than that.
2. **Every action is shown to everyone.** Crouching, aiming, reloading and stabbing all have a version other players see. Canopy was missing several of these in PvP.
3. **Feedback is stacked.** One kill gives a hit marker, a sound, a kill marker, a score change and a kill feed line, all inside a fraction of a second.
4. **The look comes from good models, baked light and dirt, before fancy effects.** This is also the cheapest part for Canopy to copy.
5. **For 1v1 and 2v2, the mode to learn from is Gunfight.** Small mirrored maps, the same guns for both sides, one life, 40-second rounds.

**What is realistic for us.** Activision reported spending $640 million on Modern Warfare (2019) over its lifetime, and more than 3,000 people have worked on the series. Canopy will not match its faces or its amount of detail. It can have guns that hold up close to the camera, one small map that looks great, and PvP that feels as quick and clear.

## How sure this is

Official Call of Duty pages would not open for the agents, so patch-note numbers come from search excerpts. Player-measured numbers are marked "measured by players". Suggestions for Canopy are ours, not Call of Duty values. The game's code is private; nobody looked for leaked code, and the technology section uses only public talks, papers and interviews.

## Every main game, first to last

| Game | What it added or changed | Lesson for Canopy |
|---|---|---|
| Call of Duty (2003) | Squadmates who react, aiming down sights, "shellshock" (ringing, blur, slow movement) | Shellshock is cheap and dramatic |
| Call of Duty 2 (2005) | Health that recharges, grenade direction marker, squad shouting | Always show where danger comes from |
| Call of Duty 3 (2006) | Button-press melee fights, throwing grenades back. Made in about eight months | Rushed scope shows |
| Modern Warfare (2007) | XP levels, Prestige, custom classes, perks, killstreaks. Chose 60 fps over destruction. Shipment map | Frame rate before spectacle |
| World at War (2008) | Pacific war, dismemberment, flamethrower, co-op, first Zombies | Closest in mood to Canopy |
| Modern Warfare 2 (2009) | More killstreaks, Spec Ops co-op. Rust map | One tall centrepiece makes a great duel map |
| Black Ops (2010) | Wager matches, bots to train on, dive to prone. Nuketown map | Give an arena its own match ending |
| Modern Warfare 3 (2011) | Streaks that reward objectives, Kill Confirmed, Face-Off (1v1 to 3v3) | Duels need maps made for duels |
| Black Ops II (2012) | Pick 10 loadout budget, League Play, branching story | A budget is a simple, fair loadout |
| Ghosts (2013) | Sliding, leaning, maps that change | New moves cannot save weak maps |
| Advanced Warfare (2014) | Boost jumps and dashes, random supply drops | No random paid power in PvP |
| Black Ops III (2015) | Wall running and power slides with the gun always usable | Keep the gun usable while moving |
| Infinite Warfare (2016) | Space setting. Sales about half of Black Ops III | Changing the fantasy can sink good work |
| WWII (2017) | Back to boots on the ground, social hub with 1v1 duels | Let waiting players duel |
| Black Ops 4 (2018) | Healing by button, Blackout battle royale, no normal campaign | Healing as a risky choice works |
| Modern Warfare (2019) | Gunfight, deep Gunsmith, scanned weapons and buildings, new engine | The template for our PvP |
| Black Ops Cold War (2020) | Larger Fireteam modes, strong three-lane maps | Simple lanes keep fights coming |
| Vanguard (2021) | Breakable cover, Champion Hill | Breakable cover suits huts and bamboo |
| Modern Warfare II (2022) | Ledge hang, swimming, dive. Removed slide cancelling | Realism must never add delay |
| Modern Warfare III (2023) | Brought slide cancelling back, more health. Lowest-rated main game | Players notice thin content |
| Black Ops 6 (2024) | Sprint, slide and dive in any direction | Faster movement needs better spawns |
| Black Ops 7 (2025) | Wall jumps. Criticised for an always-online campaign and visible AI art | Check AI images carefully |
| Modern Warfare 4 (2026) | Dropped any-direction movement, removed random hip-fire spread, ledge shimmying, 2v2 maps | Movement must feel good to the mover and to the person shooting at them |

**What never changed:** quick response, quick kills, small readable maps, constant rewards. **What players rejected:** three futuristic games in a row, loot boxes, and the slowed-down 2022 movement. Players accept new moves. They reject changes that hide information, add delay or break the fantasy.

## How a fight feels

**Time to kill** is the delay from the first hit to the kill. Measured by players, it averages about 184 ms in Modern Warfare (2019), 313 ms in Cold War and 319 ms in Modern Warfare III. Canopy's AR-07 kills in three body shots, about 236 ms, so it already sits in that range.

| Piece | What Call of Duty does | Suggested start for Canopy |
|---|---|---|
| Aim down sights | Roughly 210 to 470 ms depending on gun type | Pistol 160, SMG 200, shotgun 230, rifle 250, machine gun 380, sniper 480 ms |
| Sprint to fire | Roughly 95 to 260 ms, snipers about 450 | Pistol 100, SMG 130, rifle 180, sniper 350 ms |
| Recoil | Camera kick and gun kick are separate, and the pattern can be learned | Camera 0.35 to 0.5° up per shot, gun jumps 2 to 4 cm back on a spring |
| Being hit | A cue that barely moves your aim | 0.3° shake, aim line unchanged |
| Reload | Goes through stages; ammo counts once the magazine is in | Ammo at 60% of the reload; sprint or swap can cancel |
| Hit marker | Short, harsh and clear. Players protested when it changed | White X for 120 ms, thicker for headshots, red and growing for a kill |
| Muzzle flash | Too much hides the target, a live complaint in Modern Warfare 4 | About 30 ms, half strength while aiming |
| Gun sound | Crack, mechanical parts, tail and low thump as separate layers | Four layers, 4 to 6 versions each, indoor and outdoor tails |

## Movement and mantling

Black Ops 6 runs about 5.3 m/s at a jog, 7.2 sprinting and 8.7 in a short burst. Canopy has 4.8, 6.5 and 7.5, so its speeds are already close. What feels slow is climbing: a window vault in Canopy takes 1.0 to 1.26 seconds with no gun. The suggested targets are 0.40 s for a low vault, 0.65 s for a chest-high mantle and 0.90 s for a pull-up.

Games usually find a ledge by checking forward at several heights, checking down from just past the wall, then testing that the body fits on top.

## What other players see

Each player's game has to send stance, aim, weapon, reload and knife state, and every other game has to turn that into a pose. Guides describe Call of Duty's finishing moves as running from behind for about 2 to 3 seconds in third person. How Infinity Ward sends them over the network is not public. The reliable method is for the host to approve the move, then for every screen to play both bodies from one shared position and start time.

## Maps

- Every lane needs a purpose, a strong position needs an answer opposite, and no spot should see everything. Landmarks should tell you where you are straight after spawning. These come from Treyarch's design director.
- Infinity Ward adjusts walls behind fights so players stand out, and turns the sun so it blinds nobody.
- Jungle leaves belong at the edges and overhead, never at chest height behind a fight.
- Famous small maps share one strong landmark: Rust's tower, Nuketown's road between two houses, Shipment's containers.

## Screens and match flow

- The 2022 menus were compared to streaming apps and disliked: long sideways rows, mixed tile sizes, a Back button that left everything.
- A good loadout screen shows one large gun, a short list, clear bars and what changes when you swap.
- The final kill is the emotional peak. Show it, name the result, give the winner a short moment, then offer a rematch. Black Ops 6 was criticised for making its winner scene unskippable.
- Keep the middle of the screen clear while anyone can still shoot.

## Dying

Call of Duty multiplayer usually cuts to a killcam. A first-person fall with blinking eyes would be Canopy's own signature. Two versions are needed: about 6 seconds for story, about 2.2 seconds for PvP, so nobody sits through a long scene ten times a match. It needs a simple-fade option, because full-screen flashing and heavy camera roll make some people ill.

## The technology

- The engine began from Quake III's id Tech 3 in 2003 and was rebuilt several times. Since 2022 the studios share one engine.
- Most of its lighting is worked out beforehand and stored, with probes for moving things. That works in Canopy too.
- Guns and buildings were scanned from real ones. The realism comes from uneven shine, softened edges that catch light, dirt where hands and water would leave it, and shadows where objects touch.
- Modern Warfare (2019) recorded about 50 weapons and plays echoes from nearby walls.

| Works in Canopy | High settings only | Not for us |
|---|---|---|
| Better gun models with 2K textures, baked light, soft contact shadows, dirt and bullet-hole decals, colour grading, fog, layered gun sound | True volumetric light, screen-space reflections | Ray tracing, 16 million polygons a frame, film-quality faces |

**In order of visible realism per hour of work:** the gun in your hands, lighting and colour, dirt and contact shadows, scanned wall and floor materials, gun sound, recoil and shells, softened edges, furnished rooms, blood, characters.

## Assets and licences

Canopy's GitHub repository is public, so raw files in it count as sharing them.

| Source | OK in the public repository? |
|---|---|
| Poly Haven, ambientCG, Kenney, Sketchfab CC0 | Yes |
| Sketchfab CC-BY | Yes, with credit |
| Fab Standard, Sonniss sounds, Mixamo, Sketchfab store | No |
| Anything marked non-commercial, or ripped from a game | Never |

Use invented gun names and no maker logos. Never use Call of Duty models, sounds, logos or map copies.

## What could not be confirmed

Official server tick rates, how Call of Duty corrects for lag, its exact body-part damage table, mantle heights, slide length in seconds, hit marker duration, and how its blood is built. Treat any website giving exact numbers for these as a guess.

## Main sources

- Series history: [Call of Duty](https://en.wikipedia.org/wiki/Call_of_Duty), [IW engine](https://en.wikipedia.org/wiki/IW_(game_engine)), [Modern Warfare 4](https://en.wikipedia.org/wiki/Call_of_Duty:_Modern_Warfare_4), [budgets](https://gamefile.news/p/call-of-duty-budgets-development-costs-black-ops-modern-warfare), [team size](https://www.gamesradar.com/over-3000-people-are-working-on-call-of-duty-says-activision)
- Movement balance: [TechRadar interview](https://www.techradar.com/gaming/consoles-pc/we-want-to-make-sure-that-it-feels-really-good-to-move-but-it-also-feels-good-for-the-person-who-wants-to-shoot-you-call-of-duty-modern-warfare-4-developer-on-balancing-the-games-next-level-movement-system), [Black Ops 6 patch notes](https://callofduty.com/patchnotes/2024/08/call-of-duty-black-ops-6-open-beta-patch-notes), [mantle write-up](https://danimtz.github.io/devpost/Mantle)
- Time to kill: [Dexerto](https://www.dexerto.com/call-of-duty/cod-expert-reveals-how-modern-warfare-4s-ttk-compares-to-mw2-bo7-3389574/), [GameRevolution chart](https://www.gamerevolution.com/?p=954897)
- Hit marker: [PC Gamer](https://www.pcgamer.com/the-origin-of-call-of-dutys-most-heard-sound). Flinch: [Dexerto](https://www.dexerto.com/call-of-duty/black-ops-cold-war-dev-reveals-major-changes-to-flinch-in-multiplayer-1418782). Muzzle flash: [Dexerto](https://www.dexerto.com/call-of-duty/modern-warfare-4-devs-respond-after-players-cant-see-what-theyre-shooting-3388482/)
- Finishing moves: [Game8](https://game8.co/games/Modern-Warfare-2/archives/393708)
- Gunfight: [PC Gamer](https://www.pcgamer.com/modern-warfares-gunfight-mode-is-the-fps-in-its-purest-form). Map design: [Xbox Wire](https://news.xbox.com/en-us/2025/10/27/how-treyarch-crafts-multiplayer-maps-call-of-duty-black-ops-7/), [Dexerto](https://dexerto.com/call-of-duty/interview-call-of-duty-developers-break-down-map-design-process-2150268)
- Menus: [Kotaku](https://kotaku.com/call-of-duty-mw2-modern-warfare-multiplayer-ui-menu-1849715947). Winner scene: [Dexerto](https://www.dexerto.com/call-of-duty/black-ops-6-unskippable-winners-circle-animations-blasted-for-being-a-cringe-fest-2883955). AI art: [PC Gamer](https://www.pcgamer.com/games/call-of-duty/call-of-duty-black-ops-7-under-fire-for-using-what-sure-looks-like-ai-generated-studio-ghibli-style-calling-card-art)
- Sound: [A Sound Effect](https://www.asoundeffect.com/call-of-duty-modern-warfare-sound/). Rendering: [Advanced Warfare post-processing](https://www.iryoku.com/next-generation-post-processing-in-call-of-duty-advanced-warfare/), [precomputed lighting](https://research.activision.com/publications/archives/precomputed-lighting-in-call-of-dutyinfinite-warfare)
- Networking: [Valve](https://developer.valvesoftware.com/wiki/Source_Multiplayer_Networking). Flashing: [Xbox guideline 118](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/118)
- Licences: [Poly Haven](https://polyhaven.com/license), [ambientCG](https://docs.ambientcg.com/license/), [Sketchfab](https://sketchfab.com/licenses), [Fab](https://www.fab.com/eula), [Sonniss](https://sonniss.com/gdc-bundle-license/)
