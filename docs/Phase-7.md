# Canopy • Phase 7 / West Stockade

## 1. What changed

Hold the bound use key to rescue ten people. Gate, saw, prisoners, camera and checkpoint share the same site. Includes the beginning of the separately tested face and field revisions.

## 2. Files

* `Canopy/Source/assets/saw.glb`
* `Canopy/Source/assets/transport.glb`
* `Canopy/Source/build.cjs`
* `Canopy/Source/cage-qa.cjs`
* `Canopy/Source/expression-qa.cjs`
* `Canopy/Source/operation-qa.cjs`
* `Canopy/Source/prison-cast-qa.cjs`
* `Canopy/Source/refit-qa.cjs`
* `Canopy/Source/saw-qa.cjs`
* `Canopy/Source/src/cage.js`
* `Canopy/Source/src/campaign.js`
* `Canopy/Source/src/expression.js`
* `Canopy/Source/src/game.js`
* `Canopy/Source/src/meadow.js`
* `Canopy/Source/src/portraits.js`
* `Canopy/Source/src/prisonCast.js`
* `Canopy/Source/src/rescue.js`
* `Canopy/Source/src/saw.js`
* `Canopy/Source/src/theatreWorld.js`
* `data/missions/01-bamboo/steps.json`
* `source_assets/BambooGate.blend`
* `source_assets/Expression.blend`
* `source_assets/Saw.blend`
* `source_assets/Transport.blend`
* `tools/blender/bamboo-gate.py`
* `tools/blender/Expression.py`
* `tools/blender/Saw.py`
* `tools/blender/Transport.py`

## 3. Tools

Blender 60 Hz gate, saw and gloves. Three.js, Playwright, Chrome.

## 4. Visual evidence

[At the cut](../evidence/Rescue07/tool.jpg) · [Prisoners outside](../evidence/Rescue07/yard.jpg) · [Regroup](../evidence/Rescue07/accounted.jpg)

## 5. Verification

[Chapter checks](../evidence/Rescue07/chapters.json), [survivors](../evidence/Rescue07/survivors.json) and [spacing](../evidence/7/prisoners/spacing.json). Tested interrupt, hold, timed action, ten exits, open gate and checkpoint load.

## 6. Performance

No independent frame-rate run in this phase. Previous original-mode baseline only. 10-second Solo samples in Chrome on the RTX 3060 at a 1280 by 720 viewport. Low Power 30.07 FPS, Balanced 59.88 FPS, Ultra 59.49 FPS with 1420 by 799 internal resolution.

## 7. Quality gates

Reviewed six points from interaction to head count. First cut was hard to read, so I added local bounce light and moved the reach later. A follow-up pass will check that change.

Checks beyond the evidence above remain open. They include all poses, foot locking, terrain contact, hand and prop intersections, finger limits, animation blends, eyes, idle motion, shadow leaks, level of detail, NPC navigation, campaign recovery and multiplayer performance.

## 8. Known limits

No full two-person hug or frame-by-frame validation of finger contact. QA jumps the time of the cut between key samples.

## 9. Licenses

Original models with existing rig and materials.

## 10. Following phase

Verify the user-requested aircraft, faces, wardrobe and grass before extraction.

