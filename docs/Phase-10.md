# Canopy • Phase 10 / Squad synchronization

## 1. What changed

Host-managed chapter state, shared cinema clock and skip votes, host-validated interaction distance, guard and remote player state, rescued companions, staged boarding and checkpoints. Fixed simultaneous join race. Included the score checks and production boot separation.

## 2. Files

* `.gitignore`
* `Canopy/Source/build.cjs`
* `Canopy/Source/desktop/main.cjs`
* `Canopy/Source/desktop/phase-zero.cjs`
* `Canopy/Source/desktop/verify.py`
* `Canopy/Source/release.sha256`
* `Canopy/Source/score-qa.cjs`
* `Canopy/Source/source-archive.py`
* `Canopy/Source/src/campaign.js`
* `Canopy/Source/src/escort.js`
* `Canopy/Source/src/game.js`
* `Canopy/Source/src/jobs.js`
* `Canopy/Source/src/return.js`
* `Canopy/Source/src/routeWeather.js`
* `Canopy/Source/src/squad.js`
* `Canopy/Source/src/squadActors.js`
* `Canopy/Source/src/squadPlay.js`
* `Canopy/Source/story-wire-qa.cjs`
* `Canopy/Source/verify-build.cjs`
* `docs/asset_licenses.md`
* `README.md`

## 3. Tools

PeerJS game transport, local WebRTC channels, separate Chrome game pages, local test adapters and shared actor rig.

## 4. Visual evidence

[Host](../evidence/10/wire/finish-host.jpg) · [Guest](../evidence/10/wire/finish-guest.jpg) · [Music](../evidence/9/music/playback.json)

## 5. Verification

[Two complete clients](../evidence/10/wire/mission.json) launched, voted, advanced from the guest, converged at the trench, restored, freed ten prisoners, boarded and finished. [Room connections](../evidence/10/wire/rooms.json) passed at 2, 5 and 10. [Simulated actors](../evidence/10/actors/result.json) tested nine remotes, guard packets and hit messages.

## 6. Performance

No independent frame-rate run in this phase. Previous original-mode baseline only. 10-second Solo samples in Chrome on the RTX 3060 at a 1280 by 720 viewport. Low Power 30.07 FPS, Balanced 59.88 FPS, Ultra 59.49 FPS with 1420 by 799 internal resolution.

## 7. Quality gates

Local WebRTC passed. Tests jumped between specific chapters and accelerated boarding. Connection tests used a local signaling adapter.

Checks beyond the evidence above remain open. They include all poses, foot locking, terrain contact, hand and prop intersections, finger limits, animation blends, eyes, idle motion, shadow leaks, level of detail, NPC navigation, campaign recovery and multiplayer performance.

## 8. Known limits

No public-network playthrough, full late join matrix, high-latency run, abuse-resistance guarantee or rendering benchmarks for five and ten full clients. The transport tests alone cannot establish gameplay performance at those sizes. Rejoining depends on host and checkpoint availability.

## 9. Licenses

Existing PeerJS and project assets. No online accounts used.

## 10. Following phase

Freeze preview 2.4.0 as requested. Package Windows, macOS and source.

