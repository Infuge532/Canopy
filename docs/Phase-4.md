# Canopy • Phase 4 / Arrival and landing

## 1. What changed

Blender flight controls, original twin-engine transport, 21 bench places, cargo opening, moving wheels, propellers, runway wash, mud, landing mist, intro titles, squad-aware subtitles, live exterior and cabin cameras, hand targets and a foldable map. Space skips to the airstrip checkpoint.

## 2. Files

* `Canopy/Source/assets/transport.glb`
* `Canopy/Source/build.cjs`
* `Canopy/Source/dialogue-qa.cjs`
* `Canopy/Source/flight-qa.cjs`
* `Canopy/Source/runway-qa.cjs`
* `Canopy/Source/src/campaign.js`
* `Canopy/Source/src/dialogue.css`
* `Canopy/Source/src/dialogue.js`
* `Canopy/Source/src/flight.js`
* `Canopy/Source/src/flightArt.js`
* `Canopy/Source/src/game.js`
* `Canopy/Source/src/lighting.js`
* `Canopy/Source/src/objectiveSite.js`
* `Canopy/Source/src/runway.js`
* `Canopy/Source/transport-qa.cjs`
* `data/missions/01-bamboo/steps.json`
* `data/region.json`
* `source_assets/Flight.blend`
* `source_assets/Transport.blend`
* `tools/blender/Flight.py`
* `tools/blender/Transport.py`

## 3. Tools

Blender via bpy, 60 Hz controls and GLB, Three.js and Playwright. [Transport source](../source_assets/Transport.blend) · [Flight controls](../source_assets/Flight.blend).

## 4. Visual evidence

![Arrival](../evidence/Arrival04/aerial.jpg)

![Briefing](../evidence/Arrival04/map.jpg)

![Touchdown](../evidence/Arrival04/wheels.jpg)

[Runway](../evidence/4/runway/) · [13 frames](../evidence/Arrival04/)

## 5. Verification

node flight-qa.cjs Arrival04 after QA build. Sampled 13 times in game, checked finite camera and aircraft transforms, skip, player visibility, checkpoint and exit. node transport-qa.cjs verified 21 seats, wheel heights, 6 tracks, 19.06 m length and 22.98 m span. [Geometry](../evidence/4/transport/geometry.json) · [poses](../evidence/Arrival04/poses.json).

## 6. Performance

No independent frame-rate run in this phase. Previous original-mode baseline only. 10-second Solo samples in Chrome on the RTX 3060 at a 1280 by 720 viewport. Low Power 30.07 FPS, Balanced 59.88 FPS, Ultra 59.49 FPS with 1420 by 799 internal resolution. 34,528 triangles, 46 primitives on the airplane.

## 7. Quality gates

Geometry, seats, interaction handoff, title and cutscene skip passed in samples. No certification for all 7,021 frames, fingers, cabin contacts, all atmospherics or 21 simultaneous bodies.

Checks beyond the evidence above remain open. They include all poses, foot locking, terrain contact, hand and prop intersections, finger limits, animation blends, eyes, idle motion, shadow leaks, level of detail, NPC navigation, campaign recovery and multiplayer performance.

## 8. Known limits

Sampled before the final packed textures, air visibility adjustment, second passenger visibility and time-jump dialogue correction. Flight and step-out use authored camera tracks. The door view and boarding still need fully articulated hand and foot contacts. Seated roles use the existing suit before phase 5. The opening flight is 90 s plus 27 s of landing and exit. Blender saved the editable scenes. The optional OS thumbnail write for Flight failed.

## 9. Licenses

Original aircraft, movement, paper texture and runway effects. No third-party imports.

## 10. Following phase

Character roles, head variations and costumes.

