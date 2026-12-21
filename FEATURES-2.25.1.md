# Canopy 2.25.1 — Belt feed

The Ridge Hammer's ammo belt now feeds like a real belt-fed gun (`src/reloadWorks.js`: `beltPose`, `beltShot`, `beltTick`).

- Every shot pulls the belt up one link: the top round is stripped into the gun, every round climbs a step, and a fresh round rises out of the ammo box.
- Holding the trigger keeps the belt crawling up the whole time.
- The empty link is thrown out of the right side with the spent case.
- The hanging belt swings from the recoil.
- Under 13 rounds the tail end of the belt shows and climbs up shot by shot.

QA: `node build.cjs --out=Checks/Belt.html --qa && node belt-qa.cjs`. `reload-qa.cjs` (all 50 guns) and `npm run test:release` still pass.
Not yet checked by hand in the app, on Windows, or in co-op.
