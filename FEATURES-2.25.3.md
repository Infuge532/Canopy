# Canopy 2.25.3 — Every gun feeds

The belt feed from 2.25.2 now goes for every gun whose rounds you can see (`src/reloadWorks.js` `showStack`).

- **Magazines:** every shot strips the top round forward into the chamber and the spring pushes the whole stack up one place, zig-zagging across a double stack. The follower rides up too.
- **Drums (Rhino, Ironwood):** the rounds turn one place round the drum toward the feed.
- **Machine guns (Rhino, Ironwood, Bramble, Ridge Hammer):** red-tipped tracer every fourth round, so you can see the ammo move even when it's full.
- Big magazines that only show part of their rounds still move on every shot.
- The revolver already turned its cylinder per shot; shotguns and lever guns keep their rounds inside the tube.

QA: `node build.cjs --out=Checks/Feed.html --qa && node feed-qa.cjs Checks/Feed.html` fires every gun once and checks the rounds move and settle (40 guns; the charge launcher doesn't fire in the test). `belt-qa.cjs`, `reload-qa.cjs` (now waits for the feed to settle) and `npm run test:release` pass.
