# Canopy • Phase 3 / Mission state and checkpoints

## 1. What changed

Implemented editable mission steps, a separate Story save, objective and clue assets, HUD, pause, restart, stats, and exit. Added 16 sequential objectives, 8 automatic checkpoint boundaries, a 10-person roster and 205 dialogue rows, including 38 lines matched to the supplied English script.

## 2. Files

* `.gitignore`
* `Canopy/Source/briefing-qa.cjs`
* `Canopy/Source/build.cjs`
* `Canopy/Source/campaign-qa.cjs`
* `Canopy/Source/site-qa.cjs`
* `Canopy/Source/src/bindings.js`
* `Canopy/Source/src/briefing.css`
* `Canopy/Source/src/briefing.html`
* `Canopy/Source/src/briefing.js`
* `Canopy/Source/src/campaign.js`
* `Canopy/Source/src/game.js`
* `Canopy/Source/src/inventory.js`
* `Canopy/Source/src/objectiveSite.js`
* `data/characters/prisoners.json`
* `data/missions/01-bamboo/dialogue.json`
* `data/missions/01-bamboo/steps.json`

## 3. Tools

Three.js, the existing survivor and world codecs, localStorage, Playwright and authored mission data.

## 4. Visual evidence

![Mission field](../evidence/Mission03/field.jpg)

![Pause](../evidence/Mission03/pause.jpg)

![Continue](../evidence/Mission03/resume.jpg)

## 5. Verification

Run node campaign-qa.cjs Mission03 after building Checks/Mission03.html with --qa. [Restore evidence](../evidence/Mission03/checkpoint.json) after a simulated injury showed 71 HP, 8 armor, 13 rounds, same X/Z and objective, terrain Y correction below 3 mm. Normal healing was active in the initial run. Added the simulated recent injury timestamp for the repeat. Continued into letter interaction, restored camp again and returned to the mission menu. [Layout tests](../evidence/3/interface/results.json) use supplied test values.

## 6. Performance

No independent frame-rate run in this phase. Previous original-mode baseline only. 10-second Solo samples in Chrome on the RTX 3060 at a 1280 by 720 viewport. Low Power 30.07 FPS, Balanced 59.88 FPS, Ultra 59.49 FPS with 1420 by 799 internal resolution.

## 7. Quality gates

Pass on the tested checkpoint and both return paths. Campaign-wide state and animated actors are not yet covered.

Checks beyond the evidence above remain open. They include all poses, foot locking, terrain contact, hand and prop intersections, finger limits, animation blends, eyes, idle motion, shadow leaks, level of detail, NPC navigation, campaign recovery and multiplayer performance.

## 8. Known limits

The checkpoint is scoped to a local mission ID. The game stores the latest checkpoint. Cinematics, companions, gated encounters, boarding, recording and network replication follow. No independent Japanese voice review.

## 9. Licenses

Original props and text combined with the supplied screenplay. No new external dependencies.

## 10. Following phase

Build the transport, in-game flight and landing.

