# Canopy • Phase 7.1 / Flight, faces, captured motion and Japan grass

## 1. What changed

Rebuilt the aircraft nose, cockpit, gear and panels. More fabric across the upper arms and shoulders, rolled collar, wrinkles, button placket, curved seams and cloth wear. Added face-specific shape variation, eyebrows, independent eyelids, speech shapes, moving beards and streamed grass. Captured stride influences hip, spine, chest, neck and eye movement. Captured fists drive both hand and avatar attacks. The integrated build hooks are included in the following extraction checkpoint.

## 2. Files

* `Warning: truncated output (original token count: 5506)`
* `Total output lines: 456`

* `Canopy/Source/assets/stairway.glb`
* `Canopy/Source/assets/transport.glb`
* `Canopy/Source/assets/wardrobe.glb`
* `Canopy/Source/boarding-qa.cjs`
* `Canopy/Source/boxing-qa.cjs`
* `Canopy/Source/build.cjs`
* `Canopy/Source/cast/field-capture.json`
* `Canopy/Source/extraction-qa.cjs`
* `Canopy/Source/gait-qa.cjs`
* `Canopy/Source/meadow-qa.cjs`
* `Canopy/Source/return-party-qa.cjs`
* `Canopy/Source/squad-actors-qa.cjs`
* `Canopy/Source/src/boarding.js`
* `Canopy/Source/src/brawl.js`
* `Canopy/Source/src/cast.js`
* `Canopy/Source/src/characters/CharacterCore/CapturedStride.js`
* `Canopy/Source/src/climb.js`
* `Canopy/Source/src/flight.js`
* `Canopy/Source/src/game.js`
* `Canopy/Source/src/horizon.js`
* `Canopy/Source/src/meadow.js`
* `Canopy/Source/src/return.js`
* `Canopy/Source/src/routeWeather.js`
* `Canopy/Source/src/score.js`
* `Canopy/Source/src/squadActors.js`
* `Canopy/Source/src/squadPlay.js`
* `Canopy/Source/src/voiceDesk.js`
* `Canopy/Source/src/wardrobeStory.js`
* `Canopy/Source/transport-qa.cjs`
* `data/dialogue/mission01.json`
* `data/dialogue/visemes/m01-ambient-01-solo.json`
* `data/dialogue/visemes/m01-ambient-02-solo.json`
* `data/dialogue/visemes/m01-ambient-03-solo.json`
* `data/dialogue/visemes/m01-ambient-04-solo.json`
* `data/dialogue/visemes/m01-ambient-05-solo.json`
* `data/dialogue/visemes/m01-ambient-06-solo.json`
* `data/dialogue/visemes/m01-ambient-07-solo.json`
* `data/dialogue/visemes/m01-ambient-08-solo.json`
* `data/dialogue/visemes/m01-ambient-09-solo.json`
* `data/dialogue/visemes/m01-ambient-10-solo.json`
* `data/dialogue/visemes/m01-ambient-11-solo.json`
* `data/dialogue/visemes/m01-ambient-12-solo.json`
* `data/dialogue/visemes/m01-ambient-13-solo.json`
* `data/dialogue/visemes/m01-ambient-14-solo.json`
* `data/dialogue/visemes/m01-ambient-15-solo.json`
* `data/dialogue/visemes/m01-ambient-16-solo.json`
* `data/dialogue/visemes/m01-ambient-17-solo.json`
* `data/dialogue/visemes/m01-ambient-18-solo.json`
* `data/dialogue/visemes/m01-ambient-19-solo.json`
* `data/dialogue/viseme…4556 tokens truncated…alogue/voices/m01-orders-01-group.ogg`
* `data/dialogue/voices/m01-orders-01-pair.ogg`
* `data/dialogue/voices/m01-orders-01-solo.ogg`
* `data/dialogue/voices/m01-orders-02-group.ogg`
* `data/dialogue/voices/m01-orders-02-pair.ogg`
* `data/dialogue/voices/m01-orders-02-solo.ogg`
* `data/dialogue/voices/m01-orders-03-group.ogg`
* `data/dialogue/voices/m01-orders-03-pair.ogg`
* `data/dialogue/voices/m01-orders-03-solo.ogg`
* `data/dialogue/voices/m01-orders-04-group.ogg`
* `data/dialogue/voices/m01-orders-04-pair.ogg`
* `data/dialogue/voices/m01-orders-04-solo.ogg`
* `data/dialogue/voices/m01-orders-05-group.ogg`
* `data/dialogue/voices/m01-orders-05-pair.ogg`
* `data/dialogue/voices/m01-orders-05-solo.ogg`
* `data/dialogue/voices/m01-orders-06-group.ogg`
* `data/dialogue/voices/m01-orders-06-pair.ogg`
* `data/dialogue/voices/m01-orders-06-solo.ogg`
* `data/dialogue/voices/m01-rescue-01-solo.ogg`
* `data/dialogue/voices/m01-rescue-02-solo.ogg`
* `data/dialogue/voices/m01-rescue-03-solo.ogg`
* `data/dialogue/voices/m01-river-01-solo.ogg`
* `data/dialogue/voices/m01-trench-01-solo-player0.ogg`
* `data/dialogue/voices/m01-trench-01-solo-player1.ogg`
* `data/dialogue/voices/m01-trench-01-solo-player2.ogg`
* `data/dialogue/voices/m01-trench-01-solo-player3.ogg`
* `data/dialogue/voices/m01-trench-01-solo-player4.ogg`
* `data/dialogue/voices/m01-trench-01-solo-player5.ogg`
* `data/dialogue/voices/m01-trench-01-solo-player6.ogg`
* `data/dialogue/voices/m01-trench-01-solo-player7.ogg`
* `data/dialogue/voices/m01-trench-01-solo-player8.ogg`
* `data/dialogue/voices/m01-trench-01-solo-player9.ogg`
* `data/dialogue/voices/m01-trench-02-solo.ogg`
* `source_assets/Boarding.blend`
* `source_assets/Capture.blend`
* `source_assets/Transport.blend`
* `source_assets/TropicalBlade.blend`
* `source_assets/Wardrobe.blend`
* `tools/audio/cast.py`
* `tools/audio/parties.cjs`
* `tools/audio/verify.py`
* `tools/blender/Boarding.py`
* `tools/blender/Capture.py`
* `tools/blender/tropical-blade.py`
* `tools/blender/Wardrobe.py`

## 3. Tools

Blender bpy, [Rokoko retargeter](https://github.com/Rokoko/rokoko-studio-live-blender), actual [CMU Vicon motion capture](http://mocap.cs.cmu.edu/), Three.js, Python and Chrome. [Source hashes](../evidence/cast-refit/capture/provenance.json).

## 4. Visual evidence

[Airframe](../evidence/Refit/aerial.jpg) · [Briefing](../evidence/Refit/brief.jpg) · [Faces](../evidence/cast-refit/crew.jpg) · [Grass](../evidence/meadow/grove.jpg) · [New gate lighting](../evidence/Refit/tool.jpg)

## 5. Verification

[Walk, run, idle](../evidence/Motion08/gait.json) · [Punches and cancellation](../evidence/8/capture/boxing.json) · [Grass audit](../evidence/meadow/stats.json) · [Airframe geometry](../evidence/4/transport/geometry.json). 949,739 overlapping blade-root samples passed. 116,059–171,743 high detail blades before camera culling. 21,604 in low power.

## 6. Performance

No independent frame-rate run in this phase. Previous original-mode baseline only. 10-second Solo samples in Chrome on the RTX 3060 at a 1280 by 720 viewport. Low Power 30.07 FPS, Balanced 59.88 FPS, Ultra 59.49 FPS with 1420 by 799 internal resolution.

## 7. Quality gates

Rechecked six actors in field lighting, the briefing, the full release and the second half of the landing. Fixed 22 initial clearance errors with per-blade checks. A distant landscape edge is addressed in phase 8.

Checks beyond the evidence above remain open. They include all poses, foot locking, terrain contact, hand and prop intersections, finger limits, animation blends, eyes, idle motion, shadow leaks, level of detail, NPC navigation, campaign recovery and multiplayer performance.

## 8. Known limits

There are ten main head bases, two primary haircuts and reused rig proportions. No AAA likeness claims. Natural performance and the absence of all intersections cannot be established with these samples.

## 9. Licenses

[Hill Aerospace Museum reference](https://www.aerospaceutah.org/museum/our-collections/aircraft-collection/c-47-skytrain/) informed the original model. The motion data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217. The external add-on and raw recordings stay in the local development cache.

## 10. Following phase

Extraction, sound and cooperative play.

