# Canopy • Phase 0.7 / Playtest of the original game

## 1. What changed

Rechecked the integrated offline game before campaign development. Added a Free Roam regression test that exercises all 17 entries.

## 2. Files

* `Canopy/Source/roam-qa.cjs`

## 3. Tools

Playwright with Chrome, WebGL and a local two-page WebRTC link. No new animation or Blender assets.

## 4. Visual evidence

![Solo](../evidence/Trial07/start.jpg)

![Trench approach](../evidence/Trial07/session/site-3.jpg)

![Cause](../evidence/Trial07/cause.jpg)

[Eight Free Roam views](../evidence/Trial07/session/)

## 5. Verification

From Canopy/Source, run node build.cjs --out=Checks/Trial07.html --qa, node roam-qa.cjs Trial07 and node phase-zero-duo.cjs Trial07. Set CANOPY_TRIAL to Trial07 before running node phase-zero-qa.cjs --fx --fps. [17 routes](../evidence/Trial07/session/state.json), [12 local Duo checks](../evidence/duo-Trial07.json), [Solo results](../evidence/Trial07/field.json). Fresh Solo started with 100 HP in three trials. Tested 8 seconds of safety, 26 damage cap, cover, difficulty, cause of death, restore and super health. Guest and host exchanged real WebRTC messages and synchronized pause, damage and recovery. All Free Roam spawns advanced 0.91 to 1.76 m over 18 fixed steps, no patrol and full health.

## 6. Performance

10-second Solo samples in Chrome on the RTX 3060 at a 1280 by 720 viewport. Low Power 30.07 FPS, Balanced 59.88 FPS, Ultra 59.49 FPS with 1420 by 799 internal resolution.

## 7. Quality gates

Pass for all sampled starts, controls, HUD, surfaces, player-view pose, save, visible cause and pause. Did not certify frame-perfect motion, no clipping in every building, or performance across platforms.

Checks beyond the evidence above remain open. They include all poses, foot locking, terrain contact, hand and prop intersections, finger limits, animation blends, eyes, idle motion, shadow leaks, level of detail, NPC navigation, campaign recovery and multiplayer performance.

## 8. Known limits

Short controlled samples, same PC, local signaling. Did not test a live external room code, all-day survival, macOS hardware or a 10-player room. See [shared character limits](Phase-0.6.md).

## 9. Licenses

No new assets or licenses.

## 10. Following phase

Phase 1 adds the Canopy and Story Mode selection screen under the automatic progression instruction.

