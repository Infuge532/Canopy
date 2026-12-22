# Canopy 2.27.0 — Santa Vela island, real sound and smarter bots

Three branches in one build, on top of 2.26.0.

- **Island** (`new-free-roam-map`): free roam and Survival take place on a new island with 14 named places and two rebuilt villages. See `FEATURES-island.md`.
- **Sound** (`real-sound`): recorded footsteps that fall off with distance, a separate sound for each of the 50 guns, recorded power sounds, and sound beds and room echo for The Meridian and Drydock. Sources are in `tools/audio/sound/SOURCES.md`.
- **Bots** (`bot-map-knowledge`): PvP bots know The Meridian and Drydock: places, angles, rotations and cut-offs (`src/botMaps.js`).

Merge notes: `IsleKit.underfoot` gives the island's roads, docks, containers, decks and woods their own footsteps. Co-op and save protocol is 23, so both players need this build. PvP `VERSION` stays 28.

Checked on the merged build: release check, upgrade, legendary, gun-powers and gunworks tests, `sound-qa`, `hearing-qa`, `reload-smooth-qa`, `lobby-realms-qa`, `gun-feel-qa`, bots on both big maps, and the island drop and garrisons. `arena-qa` was cut off by a time limit after 15 passes. Not checked on the merged build: `town-qa`, `story-map-qa` and `camp-qa` (did not start), co-op, Windows, and play by hand.
