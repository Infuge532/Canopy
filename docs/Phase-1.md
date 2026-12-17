# Canopy • Phase 1 / Mode selection and roster

## 1. What changed

Two live world views, original profile route, mission folders, difficulty, squad setup, ready checks, counters, callsigns, voice choice and local single-player controls.

## 2. Files

* `Canopy/Source/build.cjs`
* `Canopy/Source/desktop/phase-zero.cjs`
* `Canopy/Source/mission-qa.cjs`
* `Canopy/Source/squad-rule-qa.cjs`
* `Canopy/Source/src/bindings.js`
* `Canopy/Source/src/game.js`
* `Canopy/Source/src/lobby.css`
* `Canopy/Source/src/lobby.js`
* `Canopy/Source/src/preview.js`
* `Canopy/Source/src/squad.js`
* `Canopy/Source/src/storyLobby.css`
* `Canopy/Source/src/storyLobby.html`
* `Canopy/Source/src/storyLobby.js`
* `Canopy/Source/src/theatre.css`
* `Canopy/Source/src/theatre.html`
* `Canopy/Source/src/theatre.js`
* `Canopy/Source/theatre-qa.cjs`
* `Canopy/Source/theatre-room-qa.cjs`
* `data/missions/01-bamboo/manifest.json`
* `data/squad.json`

## 3. Tools

Three.js live render targets, original in-world lookout, Playwright, PeerJS and an in-process transport test. No new character animation.

## 4. Visual evidence

![Menu](../evidence/Theatre01/choice.jpg)

![Missions](../evidence/1/interface/missions.jpg)

![Join](../evidence/Theatre01/join.jpg)

## 5. Verification

From Canopy/Source run node build.cjs --qa --out=Checks/Theatre01.html then node theatre-room-qa.cjs Theatre01. [Integrated smoke](../evidence/Theatre01/mission-qa.json) and [profile checks](../evidence/1/interface/results.json). Run node squad-rule-qa.cjs for [ten simulated seats](../evidence/1/room.json). This checks host and guest message routing, slot reuse and join-order scales.

## 6. Performance

No independent frame-rate run in this phase. Previous original-mode baseline only. 10-second Solo samples in Chrome on the RTX 3060 at a 1280 by 720 viewport. Low Power 30.07 FPS, Balanced 59.88 FPS, Ultra 59.49 FPS with 1420 by 799 internal resolution. Preview cadence alternates two render targets with a minimum 76 ms gap.

## 7. Quality gates

Menu checks passed on desktop and 900×560, three locks, creative entry, room and back navigation.

Checks beyond the evidence above remain open. They include all poses, foot locking, terrain contact, hand and prop intersections, finger limits, animation blends, eyes, idle motion, shadow leaks, level of detail, NPC navigation, campaign recovery and multiplayer performance.

## 8. Known limits

Mission start, checkpoint persistence, voiced lines and campaign traffic follow in later phases. Ten simulated seats are not a live network test. Silhouette artifacts on the tower preview remain under review.

## 9. Licenses

All original additions with the existing Three.js and PeerJS libraries.

## 10. Following phase

The next phase layers occupied architecture and interiors on the original terrain.

