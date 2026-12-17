# Canopy • Phase 0 review

**Canopy 2.0 overhaul / Preview 2.3.0 / 16 December 2026**

This is a test build of the original game. The approval boundary is Phase 0. I have not started Phase 0.5 or Story Mode. The performance target, all-character integration and exhaustive collision checks are still open.

## 1. What changed

The source labeled Canopy-1.5 was already shipping as 2.2.0. I copied and verified the original before editing, then used the separate Canopy-2.0 folder and phase-0 branch. The new preview displays 2.3.0 so you can distinguish it from both earlier versions. [Read the starting systems and backup record](SYSTEMS.md).

| Section 23.1 | Implementation and scope |
| --- | --- |
| 01 · Infinite health | Restores health and preserves the vest. Prevents damage and cancels an active collapse before game-over. Respects the saved preference on resume. A completed expedition stays completed. |
| 02 · Spawn safety | Three protected seconds and five quiet seconds in Survival. Rival placement requires solid cover and a minimum 60 m from expedition starts and living players at spawn. The simulation radius and pursuit were adjusted so distant enemies can still approach later. |
| 03 · Fresh expeditions | New runs clear hunger debt, kit changes, health loss, statistics and down state. Deliberate save restores follow their own path. |
| 04 · Damage feedback | Directional red arcs, panned hit cues, named cause and distance on relevant deaths. Rival damage is capped at 26 HP per rolling second. The cap is a balance choice. Other hazards have their own rules. |
| 05 · Rival perception | Four acquisition delays from 0.9 to 0.4 seconds. Accuracy increases after early attempts and falls with distance, movement or intervening brush. Dense registered vegetation blocks detection. |
| 06 · View alignment | HUD center and the projected equipment markers now agree in the sampled views. |
| 07 · Camera collision | A swept camera volume protects the play and fall views around registered geometry. |
| 08 · Movement | Step over low natural obstacles up to about 40 cm, slip on steep ground and automatically traverse eligible larger roots and rocks. The editable low-vault path lasts 44 frames at 60 Hz. |
| 09 · Full map | **M, V, N, G or Tab** open or close the map. Switch Local / Region with the wheel or Space. Select a waypoint with the mouse. **J** toggles the minimap, **U** toggles sound and **F8** resets Classic. Existing custom keys win conflicts. Opening the map pauses both Duo players. |
| 10 · Compass | A dark translucent backing and text shadow keep headings readable over a bright sky. |
| 11 · Hands | Replaced the tube and duplicate sleeve constructions with shaped, sewn sleeves and a fitted cuff. The gloves retain the original suit topology. A 17-bone source hand includes 15 limited finger joints. Five baked 60 Hz performances drive the runtime pose channels. Separate 65° hand and 80° world lenses were checked. |
| 12 · Blast presentation | Two interpolated depth layers from a procedural smoke study, a brief light, ground flecks, environmental movement, surface marking and muffled local sound. A real-time approximation with camera-facing layers. |
| 13 · Body and clothing fit | One visible skinned body per patrol, resident and tested animal. Garment groups share a skeleton. The original separate carried props remain independent. Corrected weights, posture, sleeve clearance and four imported loops. The test below caught contact problems missed by three static poses. Universal clipping freedom remains unverified. |

## 2. Files and editable sources

- [Path-by-path change list](PHASE_0_FILES.md) relative to baseline `c975615`. [Permanent rules](CANOPY_RULES.md) and [repository instructions](../AGENTS.md).
- [Survival module](../Canopy/Source/src/characters/CharacterCore/survival.js) and [balance data](../data/combat/survival.json). Map controls are in [bindings.js](../Canopy/Source/src/bindings.js) and [trail.js](../Canopy/Source/src/trail.js).
- [Editable Blender files](../source_assets/), [authoring scripts](../tools/blender/), [animation dependencies](../tools/animation/) and [all QA evidence](../evidence/).
- The full, unchanged backup is **E:\Dropbox\Ari AI Projects\Canopy-2.2.0-Backup**. All 10,132 original files matched by SHA-256. The new source ZIP contains the working project and reports. It excludes the old backup, dependency caches and packaged apps.

## 3. Tools and pipeline

Blender 5.2.6 LTS via Python bpy produced the editable scenes, animation corrections, 60 Hz samples and Cycles studies. The existing 100STYLE and Quaternius recordings and motion library remain in use. The runtime uses Three.js AnimationMixer, IK, layered visibility and procedural adjustment. The [pipeline test](../evidence/pipeline.json) stepped Rapier to rest at 0.49993 m, found a BVH hit at 2 m, built a Recast route, and exercised mixer and meshopt support. Bloom and Quarks were instantiated. The separate [lil-gui test](../evidence/field/tuning.json) changed the live cap from 26 to 20 and restored 26. [Panel screenshot](../evidence/field/tuning.jpg).

[Blender rig checks](../evidence/rigs.json) include 7,222 quarter-frame joint samples and a rehearsal of two 60 Hz Y-up GLB exports. [glTF validation](../evidence/asset-check.json) covered the bear, villagers and new bird, 19 clips total. There were zero errors and 46 warnings. The report includes warnings and related informational codes for generated tangents, skinned node hierarchy, unused data and non-power-of-two maps. A bear meshopt rehearsal reduced 5,166,892 bytes to 1,846,188 bytes and preserved the tested skin bindings. Shipping still uses the original compatible mesh encoding.

## 4. Visual review

These are captures of Blender and the game. The game pose tests use a fixed QA camera for repeatability. The first two images come from the extracted Windows app.

![Windows Solo, Temple Trail](../evidence/windows/solo.jpg)
![Windows full-screen map](../evidence/windows/map.jpg)

### First-person poses

![Hands at rest](../evidence/motion/game-01-rest.jpg)
![Reaching](../evidence/motion/game-02-reach.jpg)
![Holding food](../evidence/motion/game-03-apple.jpg)
![Drinking](../evidence/motion/game-04-water.jpg)
![Paper map](../evidence/motion/game-05-map.jpg)
![Watch and sleeve](../evidence/motion/game-07-lift.jpg)

[All eight poses and the before image](../evidence/motion/README.md). The wrist and elbow solve in the game. The gloves use baked morphs from the authoring scene.

### Character fit and motion

![Blender sleeve study](../evidence/motion/Blender-Sleeve.png)
![Blender patrol fit](../evidence/motion/Blender-patrol.png)
![Blender donor crouch](../evidence/motion/Blender-crouch_idle.png)
![Dressed game character in crouch](../evidence/motion/game-crouch_idle.jpg)
![Blender walking donor](../evidence/motion/Blender-mocap_walk_F.png)
![Walk pose on the game rig](../evidence/motion/game-mocap_walk_F.jpg)
![Resident in the running game](../evidence/residents/local1.jpg)
![Second resident in the running game](../evidence/residents/local5.jpg)

The neutral donor shows the underlying movement before the live upper-body solve. [Initial intersections](../evidence/motion/surfaces-initial.json), [43 corrected tracks](../evidence/motion/loop-check.json) and [repeat surface check](../evidence/motion/surfaces.json) document the change. The highest adjacent-key rotation on the edited tracks went from 176.174° to 12.554°.

### Short clips and effects

![Blender low vault](../evidence/world/blender-vault.webp)
![In-game vault](../evidence/world/game-vault.webp)
![Blender flight preview](../evidence/world/bird-blender.webp)
![In-game flight preview](../evidence/world/bird-game.webp)
![Blender smoke study](../evidence/field/blender-plume-22.png)
![In-game smoke](../evidence/field/plume-22.jpg)
![Damage direction](../evidence/field/damage.jpg)
![Daylight compass](../evidence/map/compass-daylight.jpg)

[More camera and terrain evidence](../evidence/world/) · [Map layouts](../evidence/map/) · [Effects sequence](../evidence/field/)

## 5. How to reproduce the checks

From Canopy/Source, install the pinned Playwright and Sharp development dependencies and Chrome. Install the [animation tool dependencies](SYSTEMS.md) for the mesh and tuning tests. The scripts below exercise a local diagnostic build in a disposable browser context. They drive actual game state, use accelerated or fixed simulation steps for some checks and avoid replacing player saves.

```powershell
node build.cjs --out=Checks/Field0.html --qa
node phase-zero-qa.cjs --fx --fps
node phase-zero-duo.cjs
node phase-zero-tune.cjs --test
node phase-zero-fit.cjs
node build.cjs --out=Checks/Map0.html --qa
node map-qa.cjs
node build.cjs --out=Checks/World0.html --qa
node phase-0-world-qa.cjs --screenshots
node build.cjs --out=Checks/Wildlife0.html --qa
node phase-0-wildlife-qa.cjs
node build.cjs --out=Checks/Residents0.html --qa
node residents0-qa.cjs
node build.cjs --out=Checks/Motion0.html --qa
node motion0-qa.cjs
python ../../tools/blender/PatrolFit.py
```

1. [Solo](../evidence/field/field.json). Open Settings and enable Infinite health. Apply simulated rival, animal, environmental and hunger damage. Force a down attempt and check saved settings, 100 HP and the 40-point test vest. Switch off, prefill a failing expedition, leave and start at Temple Trail three times. Check full HP and hunger, fresh starter kit and counters, protected and quiet windows, starting range and cover, then advance each run just over eight seconds. All three finished the check at 100 HP. These are short start tests.
2. Apply twelve rapid rival hits and check 74 HP. Compare early, later, moving and obstructed accuracy. Add and remove blocking brush. Check all four reaction delays. Advance to a defeat and confirm the same cause on both screens. Test enabling protection while falling. Restore an intentional 13 HP, empty hunger save and verify it is preserved with protection off, restored to full health with protection on, and cleared on the next fresh run.
3. [Duo](../evidence/duo.json). Connect two isolated local Chromium clients via WebRTC, host and guest, without a public signaling service. Verify starting distances to both players, guest protection and damage, replicated health, map pause on both screens, close, resume and leave. Twelve conditions passed. Internet matchmaking, latency and separate machines were outside the test.
4. [Map](../evidence/map/results.json). Toggle all five defaults, select a waypoint, check the hidden HUD, change sound, test Classic reset and inventory, load legacy and custom bindings, and open the map in Survival.
5. [World](../evidence/world/phase-0-world.json). Probe 202 registered trunks and a fall by a wall, step thresholds, a vault, slopes and 54 marker projections. No trunk breaches or measurable center offsets in those samples. Test 48 window routes, 72 bridge routes, 12 underpasses and 7,960 trench steps. No recorded route failures.
6. [Motion](../evidence/motion/checks.json). Inspect eight hand poses, skin weights and clone independence. Run the ten patrol actions at 1/240 s per sample, equivalent to 0.25× at 60 fps. Check seven triangle-group pairs using BVH refits. Recheck three deformed stances in Blender. The initial intersection test failed. Retesting after the loop and reach repairs produced zero selected pair overlaps. [Residents](../evidence/residents/results.json) included 309,080 vertex comparisons and 300 morph channels. [Wildlife](../evidence/world/wildlife-skins.json) included 8 bears, 3 foxes and 8 birds with independent skeletons and valid tested weights. Also check landing, pickup, preview and reset.
7. [Desktop](../evidence/windows/test.json). Build and verify production, extract the full Windows ZIP and run `node desktop/phase-zero.cjs "path/to/Canopy 2.3.0.exe"`. Check the real packaged title, absence of the inspection API, temporary profile, protected Solo HUD, all five map toggles, Escape, settings and return to 100 HP. The first window closed during the settings check. A hidden-window rerun completed successfully. The Mac validation compares packaged content and all 14 universal binaries. It cannot verify macOS launch or gameplay on Windows.

## 6. Measured performance

Stationary Temple Trail Solo, headless Chrome on Windows, RTX 3060, WebGL via ANGLE D3D11. After a 3.3-second warm-up per preset, count actual game draws for about 10 seconds while playing. No squad, travel, combat stress or integrated GPU benchmark is implied. Values are averages.

| Preset | Render buffer | Draws | Seconds | FPS |
| --- | --- | --- | --- | --- |
| Low Power | 1280 × 720 | 301 | 10.017 | 30.05 |
| Balanced | 1280 × 720 | 593 | 10.003 | 59.28 |
| Ultra | 1420 × 799 | 579 | 10.005 | 57.87 |

The [raw record](../evidence/field/field.json) includes actual time and driver. An [earlier pass](../evidence/field/intermediate.json) on this PC averaged 30.1, 54.8 and 56.3 FPS respectively. The last run overlapped desktop packaging, which may affect results. A WebGPU adapter was available. No renderer switch was made because cross-platform and low-power parity remains untested.

## 7. Section 2 quality checklist

**Pass** applies only to the stated test. **Fail** includes missing proof where the rule demands comprehensive coverage. **Deferred** means the content does not exist at this phase and receives no pass.

| Rule | Result | Scope |
| --- | --- | --- |
| No T/A poses | Pass in sample | No rest poses observed in the reviewed game frames. |
| Feet planted without sliding | Fail to certify | Corrected isolated ankle flips. No contact trace across all surfaces and speeds. |
| Feet touch every surface | Fail to certify | Route traversal passed. Individual feet on mud, stairs and every floor remain unmeasured. |
| No body, object or wall clipping | Fail to certify | Tested body pairs and registered camera obstacles passed. Other contacts and transitions are unproven. |
| Continuous blends | Fail to certify | Repaired four loop sources. All transitions have not been tested. |
| Correct finger direction and joint limits | Fail to certify | Fifteen constrained source joints, finite morphs and visual poses. No complete manual roll and limit review of every runtime gesture. |
| Blink interval and eye targets | Fail to certify | Resident expressions retained. Timing and conversational gaze were not tested. |
| Breathing and weight shift | Fail to certify | Resident routines and active clips were observed. All actor idles were not verified. |
| Natural first-person hands | Pass in sample | Fitted sleeve and glove review. Grip fit still varies by object. |
| Dedicated arms rig, FOV and layer | Fail to certify | Separate source controls, lenses and overlay work. The runtime uses baked hand shapes pending the common skeleton. |
| Complete first-person animation list | Fail | Missing complete library and validation, including future sawing. |
| Five player-view hand poses | Pass | Eight in-game captures. |
| No seams, texture faults or flicker | Fail to certify | Sampled views only. No complete material and surface sweep. |
| No interior light leaks | Fail to certify | No room-by-room lighting pass. |
| Smooth LOD changes | Fail to certify | Resident detail changes exercised. No full walking route audit. |
| No objective softlocks | Fail to certify | No full ten-day expedition playthrough. Campaign objectives are deferred. |
| Companions never stuck | Deferred | Future companion system. |
| Safe cutscene exit | Deferred | Story Mode is gated. |
| 60 FPS high on PC and Mac | Fail | No sustained 60 FPS result on both platforms. |
| 30+ FPS on integrated graphics | Fail to certify | Low Power was measured on a discrete GPU. |
| Targets with ten players and ten companions | Deferred | Multiplayer here supports the original Solo and Duo scope. |
| Report measured FPS | Pass | Three presets above. |
| 25–40k hero triangles and 2K textures | Fail to certify | No full player budget audit. Story heroes are deferred. |
| 12–20k NPC triangles and 1–2K maps | Fail | Dressed patrol has 41,023 triangles, 26,445 vertices and 15 material groups. |
| Three LODs per character and large structure, instancing | Fail | Resident tiers and repeated vegetation exist. Universal coverage is incomplete. |
| Aircraft budgets | Deferred | No aircraft was created. |

## 8. Known limits and shared-system status

The preview addresses all thirteen reported areas. It does not establish a glitch-free or photorealistic game. Surface checks cover selected groups on the active patrol body. Held objects, combined gestures, facial surfaces, every resident and wildlife action, transitions and every collision angle were not exhaustively checked. The original bear and resident GLBs still contain separate authored parts that are combined for rendering. Three legacy bear detail layers use vertex color without UVs. The new UV-mapped bird has stylized vertex colors. The Blender console reported an optional thumbnail cache write error. The saved studies and game captures are present.

The first shared code is the expedition health, spawn and perception module. The full Section 27 contract is scheduled for Phase 0.6. Legacy character systems remain. No story characters were created or tested. The mixed-character acceptance film is outstanding.

- Local player — Uses shared CharacterCore: NO
- Remote player — Uses shared CharacterCore: NO
- Rivals and patrols — Uses shared CharacterCore: NO
- Villagers — Uses shared CharacterCore: NO
- Bears — Uses shared CharacterCore: NO
- Foxes — Uses shared CharacterCore: NO
- Birds — Uses shared CharacterCore: NO

Blender ran via its installed Python module. No standalone Blender CLI was needed. I used the available Node and pnpm tools because the standard npm command was unavailable here. No authorized Adobe library session or new capture footage was provided. Existing licensed motion and Blender corrections covered this pass. No commercial art, video-to-motion, Cascadeur, Substance Painter, EmberGen, voice or lip-sync account was used. The plume uses an original sampled density field and lighting study. OBS Studio was unavailable in the tested setup, so Playwright captures and animated WebP clips document the local checks. Full production Rapier physics, Recast navigation, universal IK, shared character definitions, animation layers, KTX2 material conversion and production meshopt decoding are still outstanding. Audio panning was implemented but not independently auditioned through headphones.

The desktop previews are unsigned and have no Apple notarization. The Mac image was inspected on Windows only. Neither app was published.

## 9. Licenses

[Asset and tool register](asset_licenses.md) records the new project work, inherited credits, changes to adapted content and development dependency licenses. No additional third-party game footage, models, music or voices were downloaded.

## 10. Next phase, pending approval

Phase 0.5 covers movement response, first-person body and hands, interaction timing, combat feedback, effects, interface and rendering performance in the existing game. The shared-character migration follows in Phase 0.6. The existing-mode playtest follows in Phase 0.7. Story Mode remains locked until the Phase 0.7 report is approved.
