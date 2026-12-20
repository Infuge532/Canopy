# CANOPY 2.22.0

This save of the Canopy overhaul includes both the original modes and a seven-chapter Pacific rescue mission. The playable mission is **Story Mode Japan → Operation Bamboo Cage → Single player**. For cooperative play use Create room or Join room on two or more devices with the same version. The host owns checkpoints. The game also offers Free Roam and Survival in the original Canopy menu.

## PvP arena

Choose **Canopy → PvP arena** from the lobby, then create a private room or join one with its code. The host picks 1v1 or 2v2. Matches are players only, inside a round force field over the middle of the map. Each player picks three guns on the loadout screen; Midas lies in the middle of the Village map. First team to 10 kills wins, or play Duel: one life a round, shared guns, first to 6. The host also picks the map, Village or Sluice. See [2.22](FEATURES-2.22.md).

## New in 2.22.0

[PvP overhaul, a new weapon bar and 14 new guns](FEATURES-2.22.md): 14 guns with a power each (50 guns in all), takedowns, new gun feel, faster climbing, first-person death, better looking guns and buildings, the Sluice map, Duel mode, a win sequence and a clean white weapon bar.

## New in 2.21.0

[Powers in PvP and 20 more guns](FEATURES-2.21.md).

## New in 2.20.0

[Powers for the legendary and mythic guns](FEATURES-2.20.md): Eclipse blackouts with loot to sell, Tempest lightning, Fire Breath, Ghost Walk and Depth Charge.

## New in 2.19.0

[Every gun upgradable, legendary and mythic guns, drop-in characters](FEATURES-2.19.md). Gun parts and tune-ups for all sixteen guns, five Legendary and Mythic guns with exact stats and random loot, camp guns on the wall, and MetaHumans or any rigged .glb as extra characters ([guide](docs/METAHUMANS.md)). Upgrades last one game, as in [2.17.0](FEATURES-2.17.md).

## Play

Extract the entire Windows x64 ZIP and start **Canopy 2.7.0.exe** in **Canopy 2.7.0**. Keep the resources next to the executable. On a compatible Mac open the universal DMG and drag Canopy into Applications. This preview is unsigned and is not notarized. Operating systems may block it. The Mac package was assembled on Windows.

Use WASD to move, Shift to sprint, Space to jump, Control to crouch and E to interact. Hold E at the bamboo gate. Space skips a cutscene once all players vote. Use 0 for unarmed combat, 1 for the knife and 2 for the rifle. The map defaults to M, V, N, G or Tab. U controls sound and F8 resets Classic. Settings preserve custom bindings. Pause with Escape.

## Development

Read [the checkpoint reports](docs/Phase-11.md), [systems](docs/SYSTEMS.md), [project rules](docs/CANOPY_RULES.md) and [asset credits](docs/asset_licenses.md). Chapter jumps and accelerated sequences supplement interactive gameplay checks. Large-room tests cover network transport. They do not establish frame rate or latency with ten simultaneous full game clients. Generated voices and models remain work in progress.

From Canopy/Source run the following commands using Node 24. The game assets and speech are included. The developer cache, raw motion recordings, voice models, temporary profiles and Electron runtimes are excluded.

```sh
node build.cjs
node verify-build.cjs
```

The first command creates Canopy/Canopy.html. The second checks it against the saved release hash. After intentional edits, review the output before updating release.sha256. For desktop packaging use desktop/fetch.py and desktop/bundle.py. Editable art and rig sources are under source_assets and tools/blender. The mission scripts, profiles, audio and timing data are under data. See [the voice workbench](tools/audio/README.md).

### Introduced in 2.6.0

[The airstrip ambush](FEATURES-2.6.md): a cutscene and 30-soldier gunfight before extraction, a solid transport plane, blue Japanese uniforms and soldiers on the map.

### Introduced in 2.5.2

Weapon pass. The four guns no longer share one damage table. Values are at the top of `Canopy/Source/src/viewProps.js`.

- Sniper: about 10x scope (9° view), 150 m reach, rivals stay visible to 140 m through the scope, and any hit drops a rival.
- SMG: faster fire, 40 rounds, light recoil, less damage per hit that fades past 14 m.
- AR and pistol: unchanged.
- Hip-fire crosshair for all guns.

Run `node build.cjs --qa --out=Checks/Guns.html` and then `node guns-qa.cjs` to check it.

### Introduced in 2.2.0

[Meet the villagers](FEATURES-2.2.md) covers the ten new faces, individual skin and eye materials and independent performances at 60 fps. Open **Canopy/Source/assets/Residents.blend** for the entire cast. In Classic, Shift-click Temple Trail twice for Orchid Flats or three times for Mango Crossing. Choose Explore only, deploy and press **0** to approach with empty hands.

### Introduced in 2.1.0

[Bear Trail and the field kit](FEATURES-2.1.md) covers eight bear territories, the new items, the updated SMG and sniper views, and the Blender sources for this version. In Classic, Shift-click Temple Trail once to select Bear Trail. Wildlife is active with military patrols disabled. [The Blender and model guide](VILLAGERS.md) covers the new villagers, five residents in each village.

### Introduced in 2.0.0

See [the implementation guide](FEATURES-2.0.md) for the complete file map and [the character guide](VILLAGERS.md) for two model workflows. New character performances are authored in Blender at 60 fps. The project includes editable scenes. Injured patrols can retreat or surrender. Fallen patrols can stack and settle. Press Z with a held supply for a placement preview. Use Escape and Save and leave to create a local checkpoint, then open Previous games on the same profile. A duo host can reopen the original room code.

### Introduced in 1.8.0

Residents take shelter or head for the forest when they see an armed character. Face a locked home and press E to choose a door animation. The game returns to first person when it ends. See [Feature 1](FEATURE-1.md) for the full list of scripts and verification steps.

### Villages introduced in 1.7.0

The two new villages are Mango Crossing and Orchid Flats. In Classic, Shift-click Temple Trail twice for Orchid Flats or three times for Mango Crossing, then select Deploy. Each village has four homes, two workplaces and five civilian residents. The residents follow local routines, wave and offer tips. The settlements and their characters are fictional. They do not depict a specific community.

Press G for the map and select a location from the list or the map. Villages are 17 and 18. Woodland properties 19 through 54 each have a supply pickup. Five remote posts draw from the existing patrol roster. Explore only keeps patrols disabled.

The compact and long-range equipment views now use different lens effects. The original white center dot is gone. A hip-fire crosshair now shows while a gun is out and hides while aiming. The separate Blender animation library ships in its own ZIP. Its clips are for editing and import, separate from the runtime animation system.

### Default controls

| Input | Action |
| --- | --- |
| Mouse, WASD, Shift | Look, walk, sprint |
| Ctrl | Toggle crouch. Switch to hold in Settings |
| Space | Jump or vault at a valid opening |
| C | Roll in the movement direction when there is clearance |
| 0 or Numpad 0 | Toggle the leftmost COMBAT slot or restore your previous selection |
| Wheel | Cycle through available slots including Combat |
| Left / right mouse in unarmed mode | Alternating strikes / short hold |
| 1 / 2 / P / 7 / 8 | Field knife / AR / sidearm / SMG / sniper |
| 9 | Grenade. Hold primary to aim, release to throw, secondary to cancel |
| T / Y | Sticky. Primary places on a nearby surface. Y triggers your placed items |
| 3 to 6 | Configured quick slots |
| Z | Preview the held supply. Left-click to place, right-click to cancel |
| Escape | Pause, then choose Save and leave |
| E / X | Interact, pick up or stand / set down |
| E at a locked village house | Open the action menu. Select with 1, 2 or 3, or cancel with Escape |
| I / F | Inventory / inspect |
| M, V, N, G or Tab | Open or close the map. Use the wheel to change scale |
| J / H / U | Toggle minimap, HUD or audio |
| Escape | Pause, settings and reset |
| F8 | Reset the Classic round |

For lower GPU load select Low power and a frame cap. For comfort try reduced motion. You can change difficulty, infinite health, effects and input bindings in Settings. To find the new crossings, look for the pale bars across the west and east trenches on the survey. Each trench has two crossings. The lower route is accessible from the sloping ends.

## Build from source

Open a terminal in `Canopy/Source` in the extracted archive. Node 24 was used for this release. The packed art and fonts are included. You can build the complete game without downloading art, running Blender or using npm.

```
node build.cjs
node verify-build.cjs
```

The first command creates `Canopy/Canopy.html`. The second checks the production SHA-256 and confirms the absence of the QA console. After intentional source changes, the original release hash should differ. Keep QA builds separate.

To run the browser tests, install Chrome and the pinned development tools with `npm ci`. Run `npm test`. Use `npm run test:expedition` to exercise the 2.1.0 features. For the village and two-player door checks, run `npm run test:village`. For additional checks use `node profile.cjs After`, `node map-qa.cjs`, `node hand-qa.cjs` and `node duo-qa.cjs`. The co-op test creates two local Chrome clients and requires local WebRTC access. Reports are written under `Source/Checks`. Phase 0 test records are under `evidence/` at repository root. The [review report](docs/PHASE_0_REPORT.md) lists the current tests.

For desktop packaging, install Python 3.12 with Pillow and run the following after building the production HTML. The first step downloads the verified Electron 45.7.0 runtime archives.

```
python desktop/fetch.py windows mac
python desktop/bundle.py windows archive mac
```

The optional packaging tests use 7-Zip at `cache/reader/7z.exe`. Run `node desktop/smoke.cjs` on Windows for the staged app. The source archiver uses a Git checkout with the selected files tracked.

## Publish an update

The Update button, and a quiet check at launch, read the latest GitHub release of `Infuge532/Canopy`. The button shows the download progress and then changes to Restart to update. A version that does not start falls back to the last good one.

```
node updater-test.cjs
node desktop/release.cjs 2.8.1
node desktop/release.cjs 2.8.1 --publish --notes "What changed"
```

The second command builds and signs into `Releases/2.8.1` without publishing. The third makes the release public. The signing key is `~/.canopy-release/release-key.pem` on the release Mac. Never commit it, and keep a backup. Without it, installed copies cannot be updated. Use a new version number for every release and keep `manifest.json` in the latest one.

Updates replace the game page. Changes to Electron or to the main, preload or updater scripts need a new install. Copies older than 2.8.0 need 2.8.0 installed once.

## Edit the art

For the shared villager rig, skin material pipeline and facial performances in 2.2.0 see [the model guide](VILLAGERS.md). Run `npm run test:portraits` after installing the development tools to check the data without a graphics context. For 2.1.0 start with `assets/bear.blend`, `assets/villager.blend` and `cast/Expedition.blend`. Open `assets/Canopy-Props.blend` and `cast/handMotion.blend` for editable scenes. The custom sculptures, glove animation and outfit layers use `studio-art.py`, `hand-workbench.py` and `costume-build.py` with Blender 5.2.6. The compiled assets are already present. Running generators will replace their outputs. The optional retired prototype processor writes to Checks only. Some inherited meshes are available as packed game assets only.

See [the development report](ROADMAP.md) for measured results, remaining limitations and test coverage. Asset notices are in [cast credits](Canopy/Source/src/cast-credits.md), [camp credits](Canopy/Source/src/camp-credits.md) and [additional credits](Canopy/Source/src/overhaul-credits.md).
