# Canopy • Phase 5 / Cast and uniforms

## 1. What changed

Profiles drive the shared soldier rig with period outfit overlays, face meshes, helmets, individual height and width, expression tracks and companion gestures. 29 profiles include Hayes as the first of ten prisoners.

## 2. Files

* `.gitignore`
* `Canopy/Source/assets/wardrobe.glb`
* `Canopy/Source/build.cjs`
* `Canopy/Source/faces-qa.cjs`
* `Canopy/Source/src/companionArt.js`
* `Canopy/Source/src/condition.js`
* `Canopy/Source/src/flight.js`
* `Canopy/Source/src/game.js`
* `Canopy/Source/src/portraits.js`
* `Canopy/Source/src/storyCast.js`
* `Canopy/Source/src/wardrobeStory.js`
* `Canopy/Source/story-cast-qa.cjs`
* `Canopy/Source/story-profiles-qa.cjs`
* `Canopy/Source/wardrobe-qa.cjs`
* `data/characters/story.json`
* `docs/asset_licenses.md`
* `source_assets/Companion.blend`
* `source_assets/Wardrobe.blend`
* `tools/blender/Companion.py`
* `tools/blender/Wardrobe.py`

## 3. Tools

[Wardrobe.blend](../source_assets/Wardrobe.blend), [Companion.blend](../source_assets/Companion.blend), 60 Hz controls, existing resident morph tracks, Three.js skinning and live arm IK.

## 4. Visual evidence

![Cabin](../evidence/Uniform05/brief.jpg)

![Pilot](../evidence/Uniform05/pilot.jpg)

![Portraits](../evidence/5/faces/crew.jpg)

## 5. Verification

Build QA Checks/Uniform05.html, run node story-cast-qa.cjs Uniform05 and node story-profiles-qa.cjs. [Role assignments](../evidence/Uniform05/cast.json) · [Field bindings](../evidence/5/wardrobe/bind.json) · [Portrait tests](../evidence/5/faces/stats.json). A first cabin pose briefly lacked a head because distance was evaluated before the camera move. Updated the order and retested.

## 6. Performance

No independent frame-rate run in this phase. Previous original-mode baseline only. 10-second Solo samples in Chrome on the RTX 3060 at a 1280 by 720 viewport. Low Power 30.07 FPS, Balanced 59.88 FPS, Ultra 59.49 FPS with 1420 by 799 internal resolution.

## 7. Quality gates

Pass in role samples for eye closure, speech input, visibility, animation rig and grounded pose. Fails the requested standard of uniquely modeled photoreal humans and garment damage.

Checks beyond the evidence above remain open. They include all poses, foot locking, terrain contact, hand and prop intersections, finger limits, animation blends, eyes, idle motion, shadow leaks, level of detail, NPC navigation, campaign recovery and multiplayer performance.

## 8. Known limits

Uses shared CharacterCore: YES for all six Story roles for movement state and shared human skeleton. This does not establish full system parity. Existing body geometry, some modern weapon and boot details, ten head bases, two primary hair families, shader facial hair, no scanned faces or full dialogue sync in this phase.

## 9. Licenses

[License register](asset_licenses.md) includes the existing resident credits and new original clothing.

## 10. Following phase

Build playable chapter encounters and escort logic.

