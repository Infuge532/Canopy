# Canopy 2.1.0

## Where to start

Choose **Classic**. Hold Shift while clicking **Temple Trail** to cycle backwards through the starting points. One click selects **Bear Trail**, two select **Orchid Flats**, and three select **Mango Crossing**. Select **Deploy**. The first sixteen location numbers are unchanged so older saves still point to the same locations. Bear Trail is number 17.

For a quiet look at the new villagers, turn patrols off, choose either village and press **0** to put your equipment away. Five people live in each settlement. Each has a different combination of face, stature, hair, outfit, accessories and gestures. The residents belong to fictional settlements. See [the character guide](VILLAGERS.md) for the editable Blender workflow and the licensed-model alternative.

Patrols off removes military opponents. Wildlife stays active. **Infinite health** in Settings lets you watch an encounter safely. On a regular-health run a bear can knock you down, pin you and end the round. You can move out of its path and a partner can interrupt a pin. Bears roam eight areas away from the villages. The game loads high-detail fur only when you approach. Under **Settings → Impact effects**, choose **Graphic** to see the growing ground stain after a fall.

## Field kit

| Default control | In-game effect |
| --- | --- |
| 7 and 8 | Select the SMG or sniper view. Right mouse brings up the revised sight artwork. |
| 9 | Draw a grenade. Hold left mouse to preview the arc, then release to throw. The three-second clock starts at release from the character's hand. |
| T | Draw a sticky. Face a nearby solid surface until the ring appears. Click left mouse to attach it. |
| Y | Trigger your placed stickies together. The other player controls their own set. |
| Right mouse | Put the item away before committing. |

These bindings are editable in Settings. The field kit starts with four grenades and three stickies per player, replenished at the next survival dawn or on a new round. Stickies keep their world positions on stationary surfaces. They do not follow moving characters, opening doors or a falling tree. Up to six can be active per player.

“50-50” is implemented as a maximum of 50 game health points per effect with less farther out. The effect applies to nearby characters including the player, the partner and wildlife. Existing armor and infinite-health settings apply. Buildings and terrain keep their existing geometry. Effects are fictional game art. The motion, exposure and drift tracks are authored in Blender. The engine renders the particles, light, smoke and sound over the live scene.

Use **Escape → Save and leave**, then **Previous games** on the same profile. Checkpoints include wildlife, the two inventories, placed items and remaining time on throws. A partly drawn item goes back in the kit on pause. Both peers need 2.1.0 for multiplayer. The room handshake now uses protocol 9.

## Source and assets

Paths below start at `Canopy/Source` in the source ZIP. The release includes prebuilt assets. To build the game from these files, run `node build.cjs` and then `node verify-build.cjs`. See [the build guide](README.md) for the desktop distribution steps.

| Files | Purpose |
| --- | --- |
| `assets/villager.blend`, `assets/villager.glb`, `src/villagers.js` | Ten resident performance clips at 60 fps, facial and hand changes, outfits and distance-based mesh selection |
| `assets/source-art/Residents/`, `resident-actions.py`, `resident-portrait.py`, `resident-convert.py`, `resident-maps.cjs`, `villager-workbench.py` | Licensed source subset, conversion, fitting, material preparation, Blender authoring and export |
| `assets/bear.blend`, `assets/bear.glb`, `bear-workbench.py` | Original 23-bone character, textured undercoat and near-camera coat. Idle, Walk, Charge, Pounce, Maul, FlinchL, FlinchR and Fall are sampled at 60 fps. |
| `cast/Expedition.blend`, `cast/Expedition.json`, `expedition-workbench.py` | Editable first-person controls, item meshes and optical timing. The scene's hands are proxies. In game the samples drive Canopy's gloved hands, fingers and sleeves. |
| `src/encounterArt.js`, `src/charges.js` | Pose interpolation, hand placement, field kit, previews, item movement, effects and audio |
| `src/bears.js`, `src/world.js`, `src/reach.js` | Wildlife state, contact, camera, terrain alignment, movement and the Bear Trail clearing |
| `src/expedition.js`, `src/replication.js`, `src/save.js`, `src/survival.js` | Host authority, partner body poses, shared state, checkpoints and supplies |
| `src/viewProps.js` | Shared AR artwork and red mark for the SMG, graphite surround and neutral glass for the sniper. The long view includes a cached screen overlay. |
| `src/game.js`, `src/ui.html`, `src/options.css`, `src/bindings.js`, `src/inventory.js`, `src/refuge.js` | Inputs, load order, state transitions, HUD and civilian awareness |
| `build.cjs`, `package.json`, `desktop/package.json`, `release.sha256` | Embedded assets, scripts, version and release fingerprint |

## Checks

- `npm run test:expedition` builds an instrumented copy under Checks and exercises both the single-player and local two-client scenarios. It requires Chrome, Playwright and local WebRTC. The production file omits the inspection console.
- `bear-art-qa.cjs`, `resident-qa.cjs` and `scope-qa.cjs` check poses, visual variants and framing. Each test's header describes its input.
- `expedition-reel.cjs` captures four staged takes directly from the game renderer, without the HUD or audio, at 60 fps. It uses FFmpeg from the path in CANOPY_FFMPEG or from the system path.
- `desktop/smoke.cjs` accepts the path of the extracted Windows executable. It tests with a temporary profile and checks the version, village interaction, field kit, equipment views, crouch and save/resume.

The Blender export tests measure contact against a level plane. Terrain alignment is calculated at runtime. Uneven ground and extreme camera angles can still show clipping. The villagers have mesh hair and limited face controls. The three Blender projects and the packed game assets are included so these can be adjusted.
