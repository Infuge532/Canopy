# Canopy • Phase 8 / The journey home and extraction

## 1. What changed

The returning party moves in loose slots, uses paths and water movement, regroups, reacts to weapons fire and shares support poses. The airfield queue hands one traveler at a time to a 60 Hz boarding motion, then a reserved seat. A staged departure and results screen follow player boarding. Added aerial terrain and clearance, a fade and a warm horizon. Includes preparation hooks for sound and squad sync.

## 2. Files

* `Warning: truncated output (original token count: 7509)`
* `Total output lines: 620`

* `Canopy/Source/assets/stairway.glb`
* `Canopy/Source/boarding-qa.cjs`
* `Canopy/Source/boxing-qa.cjs`
* `Canopy/Source/build.cjs`
* `Canopy/Source/extraction-qa.cjs`
* `Canopy/Source/return-party-qa.cjs`
* `Canopy/Source/squad-actors-qa.cjs`
* `Canopy/Source/src/boarding.js`
* `Canopy/Source/src/climb.js`
* `Canopy/Source/src/flight.js`
* `Canopy/Source/src/game.js`
* `Canopy/Source/src/horizon.js`
* `Canopy/Source/src/reach.js`
* `Canopy/Source/src/return.js`
* `Canopy/Source/src/routeWeather.js`
* `Canopy/Source/src/score.js`
* `Canopy/Source/src/squadActors.js`
* `Canopy/Source/src/squadPlay.js`
* `Canopy/Source/src/theatreWorld.js`
* `Canopy/Source/src/voiceDesk.js`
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
* `data/dialogue/visemes/m01-ambient-100-solo.json`
* `data/dialogue/visemes/m01-ambient-101-solo.json`
* `data/dialogue/visemes/m01-ambient-102-solo.json`
* `data/dialogue/visemes/m01-ambient-103-solo.json`
* `data/dialogue/visemes/m01-ambient-104-solo.json`
* `data/dialogue/visemes/m01-ambient-105-solo.json`
* `data/dialogue/visemes/m01-ambient-106-solo.json`
* `data/dialogue/visemes/m01-ambient-107-solo.json`
* `data/dialogue/visemes/m01-ambient-108-solo.json`
* `data/dialogue/visemes/m01-ambient-109-solo.json`
* `data/dialogue/visemes/m01-ambient-11-solo.json`
* `data/dialogue/visemes/m01-ambient-110-solo.json`
* `data/dialogue/visemes/m01-ambient-111-solo.json`
* `data/dialogue/visemes/m01-ambient-112-solo.json`
* `data/dialogue/visemes/m01-ambient-113-solo.json`
* `data/dialogue/visemes/m01-ambient-1…6559 tokens truncated…1-orders-01-party6.ogg`
* `data/dialogue/voices/m01-orders-01-party7.ogg`
* `data/dialogue/voices/m01-orders-01-party8.ogg`
* `data/dialogue/voices/m01-orders-01-party9.ogg`
* `data/dialogue/voices/m01-orders-01-solo.ogg`
* `data/dialogue/voices/m01-orders-02-group.ogg`
* `data/dialogue/voices/m01-orders-02-pair.ogg`
* `data/dialogue/voices/m01-orders-02-party4.ogg`
* `data/dialogue/voices/m01-orders-02-party5.ogg`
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
* `data/music/propeller.ogg`
* `data/music/quiet.ogg`
* `tools/audio/cast.py`
* `tools/audio/parties.cjs`
* `tools/audio/README.md`
* `tools/audio/score.py`
* `tools/audio/verify.py`

## 3. Tools

Blender climb and flight, Three.js, shared field mixer, Chrome.

## 4. Visual evidence

[Airfield](../evidence/Motion08/climb.jpg) · [On board](../evidence/Motion08/rollcall.jpg) · [Departure](../evidence/Motion08/sun.jpg) · [Results](../evidence/Motion08/statistics.jpg)

## 5. Verification

[Escort path](../evidence/8/party/result.json) · [Stairs](../evidence/8/boarding/contacts.json) · [Queue](../evidence/Motion08/boarding.json). All ten made it, including save and resume after chair five. One camera sample exposed foliage near the arrival path. Expanded the approach clearance.

## 6. Performance

No independent frame-rate run in this phase. Previous original-mode baseline only. 10-second Solo samples in Chrome on the RTX 3060 at a 1280 by 720 viewport. Low Power 30.07 FPS, Balanced 59.88 FPS, Ultra 59.49 FPS with 1420 by 799 internal resolution.

## 7. Quality gates

Ten actors at 193 stair poses apiece. Approximate maximum recorded plant error 3.1 mm. Single-player extraction tested at forced milestones.

Checks beyond the evidence above remain open. They include all poses, foot locking, terrain contact, hand and prop intersections, finger limits, animation blends, eyes, idle motion, shadow leaks, level of detail, NPC navigation, campaign recovery and multiplayer performance.

## 8. Known limits

The tests place the party near the strip for the boarding segment, and exercise their trek in a separate test. Actors transition from hatch to assigned benches without walking the full interior. Close contact and every collision are not proven. This pass does not include a fully paired hug or each individual finger counting a passenger.

## 9. Licenses

Original Blender stair and aircraft work. Character, cloth and movement sources as in 7.1.

## 10. Following phase

Dialogue and score.

