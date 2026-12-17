# Canopy • Phase 0.6 / Character response and Body-cam

## 1. What changed

Implemented the shared movement and contact record, weighted animated mesh zones, flinch and cover response, validated host contact with up to 200 ms of position history, variable scope and sight styles, aim inertia and an in-flight long-range round. Added a local offline Rapier runtime, linked suit segments, local downed pose, carry/drop simulation and four wildlife or civilian adapters. Camera now tracks a bounded component of head height, and Body-cam includes REC, fatigue, lean, flare, noise, exposure and diegetic ammunition.

## 2. Files

Canopy/Source/src/characters/CharacterCore/{core,WeaponSpring,Ragdoll}.js, rapier.offline.js, liveTuning.js, game.js, models.js, condition.js, replication.js, cinema.js, lighting.js, fieldHUD.js and CSS, sound.js, options.js and HTML, motion.js, carryMotion.js, campcraft.js, survival.js, villagers.js, refuge.js, refugeNet.js, bears.js, expedition.js, injury.js and wildlife.js. See data/characters/*.json, data/combat/{camera,response}.json and Canopy/Source/build.cjs.

## 3. Tools

Existing 60 Hz Blender movement and skinned source rigs. This phase adds procedural movement, simulation, camera rendering and game logic. Rapier 0.21.0, Three.js and Web Audio run locally. F7 opens lil-gui in QA builds only.

## 4. Visual evidence

![Inspect](../evidence/06/interface/inspect.jpg)

![Stair response](../evidence/06/motion/game-stairs.jpg)

[Camera and filters](../evidence/06/interface/results.json) • [Wildlife checks](../evidence/06/world/README.md) • [Solver checks](../evidence/06/motion/ragdoll.json)

[Original scripted Body-cam playthrough](../evidence/Action06/session/play.webm) · [Simulated hip alignment, shoulder and sight timings](../evidence/Action06/session/state.json) · [Feet and foreground clearance](../evidence/Action06/session/boots.jpg)

## 5. Verification

Camera tests checked Classic, Realistic and Body-cam settings, 96° wide view, settings restoration and exposure from 1.41 inside to 0.97 outside. Validated 29 separate wildlife and resident records, live leg response, recovery and release of all four test simulations. Tested player collapse, dropped suit, stairs and restore. Repeat movement regression from the [integration test](../evidence/Probe06/session/state.json). Original-mode integration follows separately. With the QA build Checks/Action06.html, run node action-qa.cjs Action06 --record from Canopy/Source. Test logged a 0.061 radian free aim offset decaying to 0.00018, a leg reaction at 72 HP, in-flight rifle round and cleanup. Solver test logged 1,201 simulation steps, 6/6 worlds freed, zero rejected and no recorded saved hip drift. Stacking regression showed 0.81 m of descent after the lower support was removed.

## 6. Performance

[Previous measurements](Phase-0.5.md) predate Rapier. No independent sustained rate measured here. New measurements follow in 0.7.

## 7. Quality gates

Pass in sampled views for no rest pose, active held item, no missing textures and matching camera response. No certification for feet over every terrain type, finger joint limits, no intersection, every transition, eye animation or full performance and LOD targets. Story-specific checks not applicable yet.

## 8. Known limits

Uses shared CharacterCore: YES for player, rival, fox, bear, bird and villager motion state. Partner uses soldier path, no independent proof of complete integration. No character meets every Section 27 requirement. Separate rig adapters, old animation paths for animals and the resident skeleton remain. First-person arm layer stays in use. No new mocap, face rig, object penetration through wood or full world physics, BVH refit or guaranteed stability on every surface. No external OBS or subjective audio review. Local scenes use collider snapshots. Host validation rewinds translation of contact, not a complete skinned rig. Clip uses scripted resets, substitutions, selected reactions and player-view frames. It does not certify the complete 0.25× obstacle sequence.

## 9. Licenses

[License register](asset_licenses.md) includes Rapier and lil-gui. QA dependencies stay out of production.

## 10. Following phase

Original game playtest, Solo, Duo and Free Roam.

