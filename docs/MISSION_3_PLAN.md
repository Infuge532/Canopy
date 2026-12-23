# Mission 3, Mango Crossing

Built Dec 22 2026 on 2.27.1 (the original map), branch `mission-3`. Not released.
The story additions below are Claude's drafts. They are in the mission but not in the story script document.

## Story additions
- The count: a new thread. The machine keeps counting the squad. M3 ledger, last page: "Enemy unit. Six men." Later missions can pick it up: the M6 tape prints it, and M10's SQUAD counter is the machine's own.
- Captain Arai, "the Bookkeeper": runs the village, counts everything, Mission 3 boss.
- Mara, the shopkeeper. Her people punch wrong holes on purpose. That fault can give Elias his ninety seconds in M10.

## Chapters (step id)
1. Small Fingers (`m-watch`): sneak from the palms past a patrol of 4 and take farmers' clothes.
2. Nothing to See (`m-market`): walk the market unarmed with a basket. Running, crouching or crowding a guard raises suspicion. Talk to Sel (bakery), Teo (well) and Ivo (forge).
3. The Lantern (`m-shop`): scene with Mara in the General Store.
4. Quiet Hands (`m-quiet`): 8 guards. The press covers gunshots for 6 seconds in every 12. An alarm brings 6 more.
5. First Shift (`m-hall`): clear the Produce Hall, 6 guards.
6. House to House (`m-houses`): free the families in Cedar House and Moon House, 8 guards.
7. The Press (`m-press`): 7 guards, blow up the press. Scene: Elias reads Arai's ledger.
8. The Tree Line (`m-walk`): walk 8 villagers out. Waves of 5, 6 and 7.
9. Wire the Road (`m-wire`): plant three charges. Dusk. Scene: the trucks.
10. Hold the Square (`m-square`): four trucks. Push the plunger in time and two burn on the road: 49 soldiers. Miss it and there are 61. Arai comes last.
11. Best Pay All Year (`m-night`): night scene by the fire.

About 100 enemies. Villagers cannot be hurt. Hitting them gives two warnings, then the player goes down.

## Where things are
- `data/missions/03-mango/`: steps, positions and dialogue.
- `src/mango.js`: the mission. `src/mangoKit.js`: press, trucks, ledger, basket and other props.
- `Front()` at the bottom of `mango.js` gives the shared code whichever mission is active, Mango or Ridge.
- Positions are (u, v) from the village centre: world x = -150 + u, z = 98 + v.

## Checks
- `npm run test:mango`: full play-through by a bot, rules, and two players.
- `npm run look:mango`: picture sheets of scenes and places in `Checks/`.
- `node mango-perf-qa.cjs`: frame times. Run it alone, after a `--qa` build to `Checks/Mango.html`.
