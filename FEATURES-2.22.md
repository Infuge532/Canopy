# Canopy 2.22.0 · 14 new guns, each with a power

Built on 2.21.0. Both players need 2.22.0: the co-op protocol is 22 and the arena version is 24.

## The guns
| # | Gun | Rarity | Power |
|---|---|---|---|
| 36 | Rivet Gun | Uncommon | A hit pins the target: 1 s if a wall or tree is within 2 m behind it, 0.4 s in the open. A nail is left in the wall. |
| 37 | Flare Pistol | Uncommon | One flare per load. The target burns for 4 s (8 every half second), and the flare lights the spot for 8 s. |
| 38 | Brush Cutter | Uncommon | Fast, light rounds that go through up to two thin walls, planks or fences (under about 0.4 m). Bushes never stopped bullets in Canopy, so this is the extra. |
| 39 | Harpoon Rifle | Rare | One harpoon per load, on a line. A hit drags the target to 2 m from you. |
| 40 | Yellowjacket | Legendary | Rounds bend toward an enemy within about 6° of your aim, if nothing is in the way. Renamed from "Hornet", because 2.21 already has an uncommon Hornet. |
| 41 | Ricochet | Legendary | Rounds bounce off walls and the ground up to three times. |
| 42 | Ironwood | Legendary | 100-round belt. Holding the trigger speeds it from 500 to 1250 rounds a minute over 2.2 s. |
| 43 | Mirage | Legendary | Every reload leaves a shimmering copy of you for 5 s. Enemies within 45 m that were after you walk toward it and shoot it instead. |
| 44 | Tidecaller | Legendary | Pump shotgun. Each shot also sends a wave 12 m ahead that knocks enemies onto the ground for 1.3 s. |
| 45 | Lantern | Legendary | Enemies you hit glow for 6 s, drawn over walls and smoke. |
| 46 | Bramble | Legendary | 80-round machine gun. Rounds that hit the ground or a wall grow thorns for 7 s; enemies in them take 9 every half second. |
| 47 | Hydra | Mythic | Pump shotgun. Each pellet that hits splits into three pieces that fly 7 m on: through a body, or back off a wall. |
| 48 | Storm Crown | Mythic | Scoped bolt rifle. Lightning strikes where the round lands (80 within 2 m) and jumps to up to four more enemies within 9 m of each other (70, 55, 40, 30). |
| 49 | Starfall | Mythic | Hold the trigger for 1 s to charge (a marker shows where it lands), let go to fire. A meteor lands there a second later: 240 at the centre, out to 6 m. Never hurts you or your partner. |

The four regular guns turn up like any other uncommon or rare gun. The seven legendary and three mythic guns drop from the same loot tables as the others, with the same orange and pink crate glow. Each rarity's overall odds are unchanged; there are more guns to share them.

## PvP
Every new gun can be picked, like the other legendary and mythic guns since 2.20.2. Powers work with milder duel numbers (`DUEL` in `src/legendPowers.js`): Rivet holds 0.5 s, Harpoon pulls to 3 m, Tidecaller knocks a rival back and stops them firing for 0.8 s, Lantern shows the glow to the shooter's team, thorns do 4, Storm Crown 35 at the spot and 25 per jump, a meteor up to 70. Damage per round is in `bite` in `src/pvp.js`.

## Co-op
The host decides all damage, pins, pulls and knocks, as before. A guest's shots ask for the power and the host tells the guest what to draw. A guest's Ricochet, Hydra and Brush Cutter hits that go around or through cover still count on the host.

## Code
Powers: `src/legendPowers.js` (the "2.22 guns" section). Hooks: `resolveAttack`, `attack`, `refill` and the enemy aim in `src/game.js`; `WeaponSpring.shoot`; `firePellets` in `src/arsenal.js`; `wound` in `src/pvp.js`. Models: `longGun` and `sidearm` in `src/arsenal.js`, with new muzzles (spear, crown, triple, star, thorn, lantern).

## Checks
`gun-powers-test.cjs` (npm run test:powers) runs every power in Node in a small stand-in world, including co-op and PvP messages. It is part of npm run test:release. In-game look and feel still need a play test.
