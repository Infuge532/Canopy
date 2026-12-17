# Canopy • Phase 2 / Pacific jungle and occupied outposts

## 1. What changed

The campaign layer dresses 58 structures and four trench crossings with wood, roofs, bamboo, signs, lanterns, racks, cups, maps, personal effects and bedding. Added two lookouts, two field tents, three gates and Story map labels. Added the Story-only landing strip in a clearing west of the central valley, with dawn light and mist, and a path search through the original terrain.

## 2. Files

* `.gitignore`
* `Canopy/Source/build.cjs`
* `Canopy/Source/exterior-qa.cjs`
* `Canopy/Source/pacific-detail-qa.cjs`
* `Canopy/Source/region-qa.cjs`
* `Canopy/Source/src/characters/CharacterCore/Navigation.js`
* `Canopy/Source/src/game.js`
* `Canopy/Source/src/occupation.js`
* `Canopy/Source/src/pacificDetail.js`
* `Canopy/Source/src/preview.js`
* `Canopy/Source/src/quarters.js`
* `Canopy/Source/src/reach.js`
* `Canopy/Source/src/theatre.css`
* `Canopy/Source/src/theatreWorld.js`
* `Canopy/Source/src/trail.js`
* `Canopy/Source/src/world.js`
* `Canopy/Source/story-map-qa.cjs`
* `data/region.json`

## 3. Tools

Three.js site components, instanced interior details, terrain generation, existing licensed materials and local browser tests.

## 4. Visual evidence

![Trench](../evidence/2/detail/dugout.jpg)

![Gate](../evidence/2/exterior/gate.jpg)

![Runway](../evidence/Pacific02/strip.jpg)

[Map](../evidence/2/map/story-region.jpg) · [Interior details](../evidence/2/detail/README.md)

## 5. Verification

Build Checks/Pacific02.html --qa then node region-qa.cjs Pacific02. Toggle twice, stream the same player cell and compare. Original 2,424 barriers, 594 buckets and 746 local solids restored. [Seven routes](../evidence/Pacific02/grid.json) found by the navigation grid. [80 reversible placards](../evidence/2/exterior/report.json) and [144 crossing probes](../evidence/2/detail/detail.json). [Map shortcuts](../evidence/2/map/results.json).

## 6. Performance

No independent frame-rate run in this phase. Previous original-mode baseline only. 10-second Solo samples in Chrome on the RTX 3060 at a 1280 by 720 viewport. Low Power 30.07 FPS, Balanced 59.88 FPS, Ultra 59.49 FPS with 1420 by 799 internal resolution.

## 7. Quality gates

Pass for sampled views, door access, ground and map restoration. The initial different-cell comparison included unrelated streamed obstacles. Updated the test to return to the starting coordinates before counting.

Checks beyond the evidence above remain open. They include all poses, foot locking, terrain contact, hand and prop intersections, finger limits, animation blends, eyes, idle motion, shadow leaks, level of detail, NPC navigation, campaign recovery and multiplayer performance.

## 8. Known limits

Period details use existing interior shells. The trench shelters use original underpasses. The towers are decorative. Walking every path and viewing all interiors from every angle remain unverified. Japanese lettering uses the supplied glossary without native review.

## 9. Licenses

No new third-party assets.

## 10. Following phase

Campaign runtime, objectives and recoverable checkpoints.

