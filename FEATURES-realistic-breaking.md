# Realistic breaking and the battering ram

Built on 2.33.0, on the branch `realistic-breaking`. Not released.

- Things break where they are hit. Every wall, rail, crate and board is cut into
  its own pieces the first time it is touched (`src/fracture.js`, `src/smash.js`).
  What has lost its support comes down: shoot a baluster low and the top falls.
- Bullet holes are drawn from noise for each material, with a real height sheet.
- Battering ram (`src/ram.js`): last slot in PvP, in duels and First to 10, and in
  the backpack in free roam. Thin walls open in one swing, brick partitions in two
  or three. Stone and heavy steel only ring.
- Free roam: 295 houses, lodges, camp structures, fences and stalls come apart. In
  story missions they hold. Trenches, cellars, bridges and mission maps are as before.
- Both players see the same damage. A second after something settles the two games
  compare notes and mend any difference. PvP version 33, co-op protocol 25, so both
  players need the same build.
- Damage is not kept in a save, and is not sent to a player who joins later.

Checks: `rail-qa`, `smash-qa <build> <map> <ten|duel>`, `smash-duo-qa`,
`smash-bots-qa`, `smash-holes-qa`. Pictures: `break-look`, `ram-look`.
