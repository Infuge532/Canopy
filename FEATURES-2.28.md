# Canopy 2.28.0 — Mission 3 and the body-cam PvP maps

Two branches in one build, on top of 2.27.1.

- **Mission 3, Mango Crossing** (`mission-3`): eleven chapters and five scenes in the village, solo or two-player. Go in dressed as a farmer, free the families, blow up the press, wire the road and hold the square against Captain Arai. See `docs/MISSION_3_PLAN.md`.
- **PvP maps** (`bodycam-maps`): Village, Sluice, Container Yard, Temple Ruins, The Meridian and Drydock rebuilt from photo scans, each with its own sky and light, seen through a body camera. The camera can be turned off with "Body-cam in PvP" in Options. Outpost is gone. Sources are in `docs/asset_licenses.md`.

Merge notes: the branches only met in the bundle list in `build.cjs`, which now has `realSurface`, `mapMood`, `mangoKit` and `mango`. `cross-mission-qa.cjs` plays a PvP map and Mission 3 in one sitting and checks that neither leaves its light, camera or people behind.

PvP `VERSION` is 29 and the story room is `canopy-pacific-v12`, so both players need this build for PvP and Story Mode. The co-op protocol stays 22.

Checked on the merged build: release check, upgrade, legendary, gun-powers, gunworks and custom-cast tests; Mission 3 play-through, rules and two players; Mission 2 play-through, rules and two players; all six PvP maps; `maps-switch-qa`, `cross-mission-qa`, `sluice-qa`, `lobby-realms-qa` and `arena-qa`. `maps-switch-qa` timed out once on Drydock at night and passed when run again. `maps-check` failed once on Sluice and Yard at "leaving puts the solo light back": the test can read the light before the game's own clock resets it. Yard passed when run again, Sluice was not run again.

Not passing: `match-qa` fails 5 checks (duel start, win screen, rematch, skip); it also failed 5 on 2.27.1. `theatre-qa` stops at its check that the mode screen fits the window without scrolling; whether 2.27.1 does the same was not established. Testing was stopped at the owner's request. Not checked: Windows, real internet rooms, and play by hand.
