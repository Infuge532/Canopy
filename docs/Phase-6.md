# Canopy • Phase 6 / From the airstrip to the trenches

## 1. What changed

Jackson guide, stop and regroup, armed support, missing patrol investigation and clue inspection, wet crossing, outpost guards, trench routes and squad orders. Added the required prison perimeter encounter and restored patrol state.

## 2. Files

* `.gitignore`
* `Canopy/Source/assets/wardrobe.glb`
* `Canopy/Source/build.cjs`
* `Canopy/Source/guide-qa.cjs`
* `Canopy/Source/operation-qa.cjs`
* `Canopy/Source/squad-jobs-matrix.cjs`
* `Canopy/Source/squad-jobs-qa.cjs`
* `Canopy/Source/src/campaign.js`
* `Canopy/Source/src/dialogue.js`
* `Canopy/Source/src/encountersStory.js`
* `Canopy/Source/src/escort.js`
* `Canopy/Source/src/game.js`
* `Canopy/Source/src/jobs.js`
* `Canopy/Source/src/routeWeather.js`
* `Canopy/Source/src/trail.js`
* `Canopy/Source/weather-qa.cjs`
* `data/missions/01-bamboo/encounters.json`
* `data/squadJobs.json`
* `source_assets/Wardrobe.blend`
* `tools/blender/Wardrobe.py`

## 3. Tools

Three.js navigation and collision, Blender outfit adjustments and shared hand tracks, real-time wetness, Web Audio and test automation.

## 4. Visual evidence

![Guide](../evidence/Chapter06/landing.jpg)

![Clue](../evidence/Chapter06/letter.jpg)

![River](../evidence/6/world/river.jpg)

[Squad routes](../evidence/6/jobs/paths.jpg)

## 5. Verification

Build with --qa as Chapter06 then node operation-qa.cjs Chapter06. [Chapter log](../evidence/Chapter06/chapters.json). The first menu automation timed out under load. This repeat starts through the Story controller. The QA harness sets player position at objectives and injects damage to isolate trigger behavior. Four required guards blocked rescue, returned on checkpoint reload and allowed the gate objective on clearance. [Guide movement](../evidence/6/guide/path.json) tested 76 m, stop, resume, cover and restore. [Squad assignment cases](../evidence/6/jobs/results.json).

## 6. Performance

No independent frame-rate run in this phase. Previous original-mode baseline only. 10-second Solo samples in Chrome on the RTX 3060 at a 1280 by 720 viewport. Low Power 30.07 FPS, Balanced 59.88 FPS, Ultra 59.49 FPS with 1420 by 799 internal resolution.

## 7. Quality gates

Pass for tested objectives, checkpoint and guide behavior. Alternate routes were checked on the map. Continuous walking and human pacing are unverified.

Checks beyond the evidence above remain open. They include all poses, foot locking, terrain contact, hand and prop intersections, finger limits, animation blends, eyes, idle motion, shadow leaks, level of detail, NPC navigation, campaign recovery and multiplayer performance.

## 8. Known limits

The guard, route and command logic has not been tested in a full external room. Optional routes and patrol locations use the same underlying geography.

## 9. Licenses

Original campaign logic, existing game materials and audio synthesis.

## 10. Following phase

Bamboo prison and persistent rescue sequence.

