# Canopy 2.11.0 · Mission 2, longer

Story Mode only, plus one fix for explosions everywhere. Built on 2.10.0 with knife kills 2.10.1 merged in.

- Ten chapters instead of six: supply camp, climb, rope bridge, river, searchlight tower, snipers, station, message, last attack, dawn.
- 93 soldiers instead of 37: camp 10, trail 2, bridge 2, river 7, tower 1 and 8, snipers 3, station 22 and 38.
- Ladders: all three towers and the gorge can be climbed. E to grab, W and S to move, Shift to go faster, Space to let go. Long falls hurt.
- The searchlight can be taken. It points where you look, and soldiers caught in it cannot shoot.
- The station is ringed by jungle. Waves form up out of sight, with birds, shaking leaves and a whistle first. The last attack has flares, smoke, grenades and Major Kuroda.
- New scenes: the camp, the bridge collapse, the flares. New lines are subtitles only.
- Tents, fires, carts, crates, wire, logs, boulders and more in every area.
- Fixed: the first explosion could freeze the game while every material was rebuilt. Explosions now share one light.
- Story rooms use label canopy-pacific-v7, so everyone in a squad needs 2.11.0.

Code: `src/ridge.js` (mission), `src/ridgeKit.js` (props, ladders), jungle ring in `src/reach.js`.
Tests: `npm run test:ridge`, `npm run look:ridge` for contact sheets, `node ridge-perf-qa.cjs` for frame times.

Not included: the rebuilt villages (branch better-villages).
