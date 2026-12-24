# Canopy 2.35.0 — steadier frame rate, and a look closer to real footage

Two branches merged: `performance-pass` and `true-to-life`.

**Frame rate**

- Heavy background work (gun wear, building shadow, far soldiers) moved to a second thread (`src/offload.js`), and hit tests are faster (`src/fastRay.js`).
- Small plants, drops, puffs and tracers are drawn together; far soldiers use fewer triangles; hidden objects are mostly left alone (`src/pace.js`).
- Shaders are built ahead, so the first hit, the first knife kill and the gun light no longer stop the game.
- Automatic resolution: the picture gives up a little sharpness when the graphics card falls behind. It can be turned off in Options.

**Look**

- Leaves, grass, water, light, blood, bullet holes and muzzle flashes redone. Details in `FEATURES-true-to-life.md`. Presentation only: damage, AI and scores are unchanged.

PvP `VERSION` stays 34 and the co-op protocol stays 25.

Measured on `performance-pass` alone, before the merge (M3 Max): worst frame on The Meridian 14–25 ms, was 52–74. The new look added about 1.5 ms a frame on its own branch.

Not checked: the merged build was never played, tested or timed, at Eli's request. The merge joined both sides in `build.cjs`, `bloodFX.js`, `game.js`, `gunFinish.js`, `impactFX.js` and `mapMood.js`. Known from before: rare 40–55 ms frames on The Yard, one 98 ms frame in a 12-rival fight, and the first opening of Loadout from the menu freezes for about 3 seconds (a fix sits uncommitted on `loadout-freeze`, not included). Never run on Windows or a slow computer.
